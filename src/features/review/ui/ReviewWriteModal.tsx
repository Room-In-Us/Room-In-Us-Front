import { track } from '../../../shared/utils/analytics';
import styled from "styled-components";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from "react-router-dom";
import { isAxiosError } from 'axios';
import { useRecoilState, useRecoilValue, useResetRecoilState, useSetRecoilState } from 'recoil';
import { reviewModalState, reviewSectionState, reviewStateFamily } from "../../themeDetail/model/reviewAtom";
import ReviewFirst from "./ReviewFirst";
import ReviewSecond from "./ReviewSecond";
import ReviewThird from "./ReviewThird";
import CloseIcon from "../../../shared/assets/icons/reviewWrite/closeicon.svg";
import LikeIcon from "../../../shared/assets/icons/reviewWrite/likeIcon.svg";
import ReviewLast from "./ReviewLast";
import useBodyScrollLock from '../../../shared/hooks/useBodyScrollLock';
import { postReviewAPI } from "../api/postReviewAPI";
import { putMyReviewAPI } from "../../mypage/api/myReviewAPI";
import PopUpModal from "../../../shared/components/PopUpModal";
import UnsavedChangesPopUp from "../../../shared/components/UnsavedChangesPopUp";
import useUnsavedChangesGuard from "../../../shared/hooks/useUnsavedChangesGuard";
import type { ReviewThemeData } from './ReviewFirst';
import type { ReviewDraftParticipant, ReviewDraftState } from '../../themeDetail/model/reviewAtom';
import type { ThemeDetailResponse } from '../../themeDetail/api/types';
import type { MyReviewPathParam, ThemeReservationResponse } from '../../mypage/api/types';
import type { ThemeReviewMutationInput, ThemeReviewMutationParticipant } from '../../../shared/types/review';
import { pressable } from '../../../shared/utils/pressable';
import useDialogFocus from '../../../shared/hooks/useDialogFocus';

type ReviewWriteModalProps = {
  themeData: ReviewThemeData & {
    storeName?: ThemeReservationResponse['storeName'];
    storeInfo?: Pick<ThemeDetailResponse['storeInfo'], 'storeName'>;
  };
  reviewId?: MyReviewPathParam;
  isEditMode?: boolean;
  onUpdated?: () => void | Promise<void>;
};
type SubmittedReviewData = Omit<ReviewDraftState, 'uiState'>;
type CompletedReviewData = Omit<SubmittedReviewData, 'reviewId'> & {
  reviewId: MyReviewPathParam | null;
  themeName: string;
  storeName: string;
  thumbnailUrl: string;
  participantCnt: number;
};
type SaveRequest = { generation: number };

function ReviewWriteModal({ themeData, reviewId, isEditMode, onUpdated }: ReviewWriteModalProps) {
  const navigate = useNavigate();

  // 상태 관리
  const setReviewModalOpen = useSetRecoilState(reviewModalState);
  useBodyScrollLock(); // 작성 중 뒤 화면 스크롤 잠금 (#501)
  const dialog = useDialogFocus();
  const [reviewSection, setReviewSection] = useRecoilState(reviewSectionState);
  const isModalOpen = useRecoilValue(reviewModalState);
  const [reviewData,] = useRecoilState(reviewStateFamily(themeData.themeId));
  const resetReview = useResetRecoilState(reviewStateFamily(themeData.themeId));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorModalOpen, setErrorModalOpen] = useState(false);
  const [errorMessages, setErrorMessages] = useState<string[]>([]);
  // 검증 오류 항목 없이 저장이 실패했을 때 보여 줄 문구 (#500)
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);
  const [completedReviewData, setCompletedReviewData] = useState<CompletedReviewData | null>(null);
  const saveGeneration = useRef(0);
  const inFlightSave = useRef<SaveRequest | null>(null);
  const saveSessionOpen = useRef(isModalOpen);

  // 저장 안 한 변경이 있으면 나갈 때 확인 (#551). 성향에서 숙련도를 자동으로 채우는 값은 변경으로 보지 않도록,
  // 처음 만지는 순간의 값을 기준으로 삼고 그 뒤로 달라졌을 때만 변경으로 본다. 완료 화면(last)은 이미 저장됨.
  const baselineRef = useRef<string | null>(null);
  const markTouched = () => { if (baselineRef.current === null) baselineRef.current = JSON.stringify(reviewData); };
  const guard = useUnsavedChangesGuard(
    reviewSection !== 'last' && baselineRef.current !== null && JSON.stringify(reviewData) !== baselineRef.current,
  );

  // ID가 같아도 닫기·재진입·A → B → A는 서로 다른 저장 세션이다.
  // commit 직후의 응답도 보호하도록 passive effect보다 먼저 무효화한다.
  useLayoutEffect(() => {
    saveGeneration.current += 1;
    inFlightSave.current = null;
    saveSessionOpen.current = isModalOpen;
    setIsSubmitting(false);
    return () => {
      saveGeneration.current += 1;
      inFlightSave.current = null;
      saveSessionOpen.current = false;
    };
  }, [isModalOpen, isEditMode, themeData.themeId, reviewId]);

  // 모달 닫기 핸들러
  const handleClose = () => {
    if (!isEditMode && reviewSection !== 'last' && themeData.themeId != null) {
      const stepNumber = reviewSection === 'first' ? 1 : reviewSection === 'second' ? 2 : 3;
      track('review_abandon', { theme_id: themeData.themeId, step_number: stepNumber });
    }
    saveGeneration.current += 1;
    inFlightSave.current = null;
    saveSessionOpen.current = false;
    setReviewModalOpen(false);
  };

  const handleShare = () => {
    if (!completedReviewData) return;

    saveGeneration.current += 1;
    inFlightSave.current = null;
    saveSessionOpen.current = false;
    setReviewModalOpen(false);
    track('review_share_start', { theme_id: themeData.themeId, entry_type: isEditMode ? 'mypage' : 'write_complete' });
    navigate('/review/share', {
      state: {
        reviewData: completedReviewData,
        themeId: themeData.themeId,
      },
    });
  };

  // 초기화 효과
  useEffect(() => {
    if (isModalOpen) {
      if (!isEditMode) {
        resetReview();
      }
      setReviewSection("first");
      setCompletedReviewData(null);
    }
  }, [isModalOpen, isEditMode, resetReview, setReviewSection]);

  const sectionComponents = [
    <ReviewFirst themeData={themeData} key="first" />, 
    <ReviewSecond themeData={themeData} key="second" />, 
    <ReviewThird themeData={themeData} key="third" />, 
    <ReviewLast themeData={themeData} isEditMode={isEditMode} key="last" />
  ];

  const currentSectionIndex = ["first", "second", "third", "last"].indexOf(reviewSection);

  // 다음 화면 이동
  const goNext = () => {
    if (reviewSection === "first") {
      if (!isEditMode) track('review_step_next', { theme_id: themeData.themeId, step_number: 2 });
      setReviewSection("second");
      return;
    }

    if (reviewSection === "second") {
      // 동행자 숙련도는 미선택 가능, 본인 숙련도만 필수 (#371)
      if (!reviewData.participantList[0]?.proficiency) {
        setErrorMessages(["본인의 숙련도를 선택해주세요."]);
        setErrorModalOpen(true);
        return;
      }

      if (!isEditMode) track('review_step_next', { theme_id: themeData.themeId, step_number: 3 });
      setReviewSection("third");
      return;
    }

    if (reviewSection === "third") {
      setReviewSection("last");
    }
  };

  // 이전 화면 이동
  const goPrev = () => {
    if (reviewSection === "second") setReviewSection("first");
    else if (reviewSection === "third") setReviewSection("second");
  };  

  // 필수 데이터 검증 함수
  const validateRequiredFields = (data: ReviewDraftState): string[] => {
    const missingFields: string[] = [];
    const fieldNames = {
      satisfactionLevel: '총평 점수',
      review: '총평 선택',
      level: '난이도 점수',
      horrorLevel: '공포도 점수',
      activityLevel: '활동성 점수',
      storyLevel: '스토리 점수',
      interiorLevel: '인테리어 점수'
    };

    // satisfactionLevel 검증
    if (!data.satisfactionLevel || data.satisfactionLevel === 0) {
      missingFields.push(fieldNames.satisfactionLevel);
    }

    // review 검증
    if (!data.review) {
      missingFields.push(fieldNames.review);
    }

    // level 검증
    if (data.level === null || data.level === undefined || data.level === 0) {
      missingFields.push(fieldNames.level);
    }

    // horrorLevel 검증: 0점(없음)은 유효한 선택 (#328)
    if (data.horrorLevel === null || data.horrorLevel === undefined) {
      missingFields.push(fieldNames.horrorLevel);
    }

    // activityLevel 검증: 0점(없음)은 유효한 선택 (#328)
    if (data.activityLevel === null || data.activityLevel === undefined) {
      missingFields.push(fieldNames.activityLevel);
    }

    // storyLevel 검증
    if (data.storyLevel === null || data.storyLevel === undefined) {
      missingFields.push(fieldNames.storyLevel);
    }

    // interiorLevel 검증
    if (data.interiorLevel === null || data.interiorLevel === undefined) {
      missingFields.push(fieldNames.interiorLevel);
    }

    return missingFields;
  };

  const parseServerErrors = (rawMsg: string): string[] => {
    const messages: string[] = [];
    const EXCLUDE_PHRASES = [
      "0.5 단위로 입력해 주세요"
    ];

    rawMsg
      .split("\n")
      .map(l => l.trim())
      .filter(Boolean)
      .forEach(line => {
        // 검증 오류는 「필드: 메시지」 꼴이다. 「요청 오류: ...」 같은 일반 문구는 항목으로 보지 않는다. (#500)
        const message = /^[A-Za-z_][\w.[\]]*:\s*(.+)$/.exec(line)?.[1]?.trim();
        if (!message) return;

        // 제외 문구 필터링
        if (EXCLUDE_PHRASES.some(p => message.includes(p))) return;

        messages.push(message);
      });

    return messages;
  };

  // 저장 실패 안내: 검증 오류 항목이 있으면 목록으로, 없으면 서버 문구(없으면 일반 문구)를 보여 준다. (#500)
  const showSaveError = (rawMsg?: string | null) => {
    const parsed = parseServerErrors(rawMsg ?? '');
    setErrorMessages(parsed);
    setSaveErrorMessage(parsed.length > 0 ? null : rawMsg?.trim() || '잠시 후 다시 시도해 주세요.');
    setErrorModalOpen(true);
  };

  const closeErrorModal = () => {
    setErrorModalOpen(false);
    setSaveErrorMessage(null);
  };

  const buildShareReviewData = (
    submittedReviewData: SubmittedReviewData,
    submittedReviewId?: MyReviewPathParam,
  ): CompletedReviewData => {
    const storeName = themeData?.storeName || themeData?.storeInfo?.storeName || '';
    const thumbnailUrl = themeData?.img || themeData?.themeImg || '';

    return {
      ...submittedReviewData,
      reviewId: submittedReviewId ?? reviewId ?? submittedReviewData.reviewId ?? null,
      themeId: themeData?.themeId,
      themeName: themeData?.themeName || '',
      storeName,
      thumbnailUrl,
      participantCnt: submittedReviewData.participantList.length,
    };
  };


  const handleSubmit = async () => {
    // state 반영 전의 연속 클릭과 닫힌 모달의 이전 핸들러도 차단한다.
    if (!isModalOpen || !saveSessionOpen.current || inFlightSave.current) return;
    
    // 플레이 인원 숙련도 검증: 본인만 필수, 동행자는 미선택 가능 (#371)
    if (!reviewData.participantList[0]?.proficiency) {
      setErrorMessages(["본인의 숙련도를 선택해주세요."]);
      setErrorModalOpen(true);
      return;
    }

    const themeId = themeData.themeId;
    if (themeId == null || (isEditMode && (reviewId == null || reviewId === ''))) {
      setErrorMessages([themeId == null ? '테마 정보를 확인할 수 없습니다.' : '수정할 후기 정보를 확인할 수 없습니다.']);
      setErrorModalOpen(true);
      return;
    }

    // 누락(undefined) 특이 사항은 보정하지 않는다. 기존 후기에 null로 저장된 특이 사항은 빈 값으로 보낸다. (#449)
    // 미선택 숙련도('' 또는 누락)는 서버 enum 변환이 실패하지 않도록 null로 보낸다. (#371)
    const participants: ReviewDraftParticipant[] = reviewData.participantList.map(participant => ({
      ...participant,
      proficiency: participant.proficiency || null,
      remark: participant.remark === null ? '' : participant.remark,
    }));
    if (!participants.every((participant): participant is ReviewDraftParticipant & ThemeReviewMutationParticipant =>
      participant.proficiency !== undefined && typeof participant.remark === 'string'
    )) {
      const invalidRemarks = participants
        .map((participant, index) => typeof participant.remark !== 'string' ? index + 1 : null)
        .filter(Boolean);
      setErrorMessages([`플레이 인원 ${invalidRemarks.join(', ')}번의 특이 사항 입력 상태를 확인해주세요.`]);
      setErrorModalOpen(true);
      return;
    }

    const missingFields = validateRequiredFields(reviewData);
    if (missingFields.length > 0) {
      setErrorMessages(missingFields);
      setErrorModalOpen(true);
      return;
    }

    const { uiState, ...draftData } = reviewData;
    void uiState;
    const serverData = { ...draftData, participantList: participants } satisfies ThemeReviewMutationInput;
    const sharePayload = buildShareReviewData(serverData);
    const request: SaveRequest = { generation: saveGeneration.current };
    inFlightSave.current = request;
    const isCurrentRequest = () =>
      saveGeneration.current === request.generation && inFlightSave.current === request;

    setIsSubmitting(true);
  
    try {
      // 수정 모드
      if (isEditMode) {
        // 위 ID 검증을 통과한 수정 요청만 보낸다.
        if (reviewId == null || reviewId === '') return;
        await putMyReviewAPI(themeId, reviewId, serverData);
        if (!isCurrentRequest()) return;

        // PUT 응답은 문자열이며, 수정 대상 ID를 그대로 공유에 사용한다.
        setCompletedReviewData(buildShareReviewData(serverData, reviewId));
        if (onUpdated) onUpdated();
        if (!isCurrentRequest()) return;
        resetReview();
        setReviewSection("last");
        return;
      }
  
      // 작성 모드
      const response = await postReviewAPI(themeId, serverData);
  
      if (!response.success) {
        if (!isCurrentRequest()) return;
        showSaveError(response.message);
        return;
      }
  
      const [hours, minutes, seconds] = serverData.remainingTime?.split(':').map(Number) ?? [];
      const timeLeft = (hours ?? 0) * 60 + (minutes ?? 0) + (seconds ?? 0) / 60;
      track('review_submit', {
        theme_id: themeId,
        rating: serverData.satisfactionLevel,
        verdict: serverData.review,
        is_escaped: serverData.isEscaped,
        hint_count: serverData.usedHint,
        play_member_count: serverData.participantList.length,
        time_left_min: serverData.remainingTime && Number.isFinite(timeLeft) ? timeLeft : undefined,
        has_comment: Boolean(serverData.reviewComment.trim()),
      });
      if (!isCurrentRequest()) return;
      const createdReviewId = response.data?.reviewId ?? null;
      setCompletedReviewData({
        ...sharePayload,
        reviewId: createdReviewId,
      });
      if (onUpdated) onUpdated();
      if (!isCurrentRequest()) return;
      resetReview();
      setReviewSection("last");
  
    } catch (err) {
      if (!isCurrentRequest()) return;
      console.error("후기 전송 실패:", err);
      // 실패를 알리고, 입력값은 그대로 두어 다시 시도할 수 있게 한다. (#500)
      showSaveError(isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : null);
    } finally {
      if (isCurrentRequest()) {
        inFlightSave.current = null;
        setIsSubmitting(false);
      }
    }
  };

  return (
    <ModalWrapper
      {...dialog}
      onMouseDownCapture={markTouched}
      onTouchStartCapture={markTouched}
      onKeyDownCapture={markTouched}
      onChangeCapture={markTouched}
    >

      <ModalHeader>
        <Wrap>
          <Btn src={LikeIcon} />
          <ModalTitle>{isEditMode ? "후기 수정하기" : "후기 작성하기"}</ModalTitle>
        </Wrap>
        {/* 저장 중엔 닫기·이전을 막는다. 닫아도 저장은 끝까지 가서, 다시 쓰면 후기가 두 개 생김 (#537) */}
        <CloseBtn {...pressable} aria-label="닫기" src={CloseIcon} onClick={isSubmitting ? undefined : () => guard.request(handleClose)} aria-disabled={isSubmitting} />
      </ModalHeader>

      <Wrapper>

        {sectionComponents[currentSectionIndex]}

        {/* 버튼 영역 */}
        {reviewSection === "first" && (
          <NextBtn {...pressable} onClick={goNext} $isFirstLast>
            <NextBtnText>다음</NextBtnText>
          </NextBtn>
        )}
        {reviewSection === "second" && (
          <BtnSection>
            <PrevBtn {...pressable} onClick={goPrev}>
              <PrevBtnText>이전</PrevBtnText>
            </PrevBtn>
            <NextBtn {...pressable} onClick={goNext} $isCompact>
              <NextBtnText>다음</NextBtnText>
            </NextBtn>
          </BtnSection>
        )}

        {reviewSection === "third" && (
          <BtnSection>
            <PrevBtn {...pressable} onClick={isSubmitting ? undefined : goPrev} aria-disabled={isSubmitting}>
              <PrevBtnText>이전</PrevBtnText>
            </PrevBtn>
            <NextBtn {...pressable} onClick={handleSubmit} aria-disabled={isSubmitting} $isCompact>
              <NextBtnText>
                {isSubmitting ? "저장 중…" : isEditMode ? "후기 수정 완료" : "후기 작성 완료"}
              </NextBtnText>
            </NextBtn>
          </BtnSection>
        )}

        {reviewSection === "last" && (
          <BtnSection>
            <PrevBtn {...pressable} onClick={handleClose}>
              <PrevBtnText>닫기</PrevBtnText>
            </PrevBtn>
            <NextBtn {...pressable} onClick={handleShare} $isCompact>
              <NextBtnText>공유하기</NextBtnText>
            </NextBtn>
          </BtnSection>
        )}
      </Wrapper>

      {/* 에러 모달 */}
      <PopUpModal
        isOpen={errorModalOpen}
        title={isEditMode ? "후기 수정 실패" : "후기 작성 실패"}
        message={saveErrorMessage ? `후기 ${isEditMode ? '수정' : '작성'}에 실패했습니다.` : "다음 필수 항목이 누락되었습니다."}
        subMessage={saveErrorMessage}
        messageList={saveErrorMessage ? null : errorMessages}
        confirmText="확인"
        showCancel={false}
        onConfirm={closeErrorModal}
        onCancel={closeErrorModal}
      />
      <UnsavedChangesPopUp guard={guard} />
    </ModalWrapper>
  )
}

export default ReviewWriteModal;

// CSS
const ModalWrapper = styled.div`
  font-size: 1rem; /* 0.8rem이면 칸 제목 11.2px·선택지 9.6px로 작아서 1rem (#636) */
  border-radius: 0.625em;
  width: 40em;
  height: 43.75em;
  // 가로 모드처럼 낮은 화면에서 닫기·아래 버튼이 화면 밖으로 나가지 않게 (#481). 넘치는 내용은 단계별 화면 안에서 스크롤됨
  max-height: 100vh;
  max-height: 100dvh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  background: var(--RIU_Monochrome-10, #F9F9FB);

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 0.8rem; /* 모바일은 기존 크기 유지 (#636) */
    width: 22.1875rem;
  }
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.625em;
  width: 100%;
  box-sizing: border-box;
  border-bottom: 1px solid var(--RIU_Monochrome-30, #E7E8ED);
`;

const Wrap = styled.div`
  display: flex;
  justify-content: center;
  gap: 0.625em;
`;

const ModalTitle = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  
  color: var(--RIU_Monochrome-100, #818496);
  font-family: Pretendard-Bold;
  font-size: 0.875em;
`;

const Btn = styled.img`
  width: 1.25em;
  height: 1.25em;
`;

const CloseBtn = styled.img`
  width: 1.25em;
  height: 1.25em;
  cursor: pointer;

  &[aria-disabled='true'] {
    opacity: 0.4;
    cursor: default;
  }
`;

const Wrapper = styled.div`
  width: 100%;
  height: 100%;
  padding: 1.25em 1.875em;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  box-sizing: border-box;
  flex: 1;
  min-height: 0;  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    padding: 1.25em;
  }
`;

const BtnSection = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 1.25em;
  width: 100%;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    gap: 1em;
  }
`;

const PrevBtn = styled.div`
  display: flex;
  width: calc(100% - 23.125em - 1.25em);
  padding: 0.875em 0em;
  justify-content: center;
  align-items: center;
  border-radius: 2.5em;
  background: var(--RIU_Primary-0, #E8EAFF);
  box-sizing: border-box;
  cursor: pointer;

  &[aria-disabled='true'] {
    opacity: 0.5;
    cursor: default;
  }

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    width: 7.125em;
    height: 2.5em;
  }
`;

const PrevBtnText = styled.div`
  color: var(--RIU_Primary-100, #718FF2);
  font-family: Pretendard-Bold;
  font-size: 1em;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 0.875em;
  }
`;

const NextBtn = styled.div<{ $isCompact?: boolean; $isFirstLast?: boolean }>`
  display: flex;
  width: ${({ $isCompact }) => $isCompact ? '23.125em' : '100%'};
  height: 3.125em;
  padding: 0.875em 0em;
  justify-content: center;
  align-items: center;
  border-radius: 2.5em;
  background: var(--RIU_Primary-Gradient-02, linear-gradient(282deg, #5B6ACC 0%, #718FF2 100%));
  box-sizing: border-box;
  cursor: pointer;

  &[aria-disabled='true'] {
    opacity: 0.5;
    cursor: default;
  }

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    width: ${({ $isFirstLast }) => $isFirstLast ? '100%' : 'calc(100% - 7.125em - 1em)'};
    height: 2.5em;
  }
`;

const NextBtnText = styled.div`
  color: var(--RIU_Monochrome-10, #F9F9FB);
  font-family: Pretendard-Bold;
  font-size: 1em;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 0.875em;
  }
`;
