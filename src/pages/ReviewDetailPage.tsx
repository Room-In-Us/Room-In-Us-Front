import { openTrackedReservation, track } from '../shared/utils/analytics';
import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import styled from "styled-components";
import { useNavigate, useParams } from "react-router-dom";
import { navigateBackWithinApp } from "../shared/utils/navigation";
import { isAxiosError } from 'axios';
import NotFoundPage from './NotFoundPage';
import LeftArrowIcon from "../shared/assets/icons/common/arrow/leftArrow.svg?react";
import ThemeOverviewCard from "../features/themeDetail/ui/ThemeOverviewCard";
import ReviewInfoSection from "../features/reviewDetail/ui/ReviewInfoSection";
import { useRecoilValue, useSetRecoilState } from 'recoil';
import ReviewWriteModal from "../features/review/ui/ReviewWriteModal";
import { reviewModalState, reviewStateFamily } from "../features/themeDetail/model/reviewAtom";
import type { ThemeReviewDetailResponse } from "../features/reviewDetail/api/types";
import { getThemeDetailAPI } from "../features/themeDetail/api/themeDetailAPI";
import { getThemeDetailPath } from "../features/themeDetail/lib/themeDetailPath";
import useDevice from "../shared/hooks/useDevice";
import MoreIcon from "../shared/assets/icons/common/more.svg?react";
import CloseIcon from "../shared/assets/icons/survey/modalCancelIcon.svg?react"
import ReservationIcon from "../shared/assets/icons/themeDetail/reservationIcon.svg?react";
import CalenderIcon from "../shared/assets/icons/themeDetail/scheduleIcon.svg?react";
import PencilIcon from "../shared/assets/icons/themeDetail/pencilIcon.svg?react";
import useAuthSession from "../shared/hooks/useAuthSession";
import useBackdropClose from "../shared/hooks/useBackdropClose";
import ScheduleModal from "../features/schedule/ui/ScheduleModal";
import { requestScheduleClose, scheduleModalState } from "../features/schedule/modal/scheduleAtom";
import PopUpModal from "../shared/components/PopUpModal";
import type { ThemeDetailView } from '../features/themeDetail/model/themeDetailView';
import { rememberLoginReturnPath } from '../shared/utils/loginReturnPath';
import { pressable } from '../shared/utils/pressable';

function ReviewDetailPage() {
  // 상태 관리
  const isModalOpen = useRecoilValue(reviewModalState);
  const setReviewWriteModal = useSetRecoilState(reviewModalState);
  const [themeDetailState, setThemeDetail] = useState<ThemeDetailView>({});
  const [isFloatingButtonOpen, setIsFloatingButtonOpen] = useState(false);
  const setScheduleWriteModal = useSetRecoilState(scheduleModalState);
  const modalState = useRecoilValue(scheduleModalState);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  // 후기 상세에서 내 후기 수정 (#365)
  const [editReviewId, setEditReviewId] = useState<number | null>(null);
  const [reviewReloadKey, setReviewReloadKey] = useState(0);
  // 없는 테마·후기(조회 404, 숫자 아닌 번호는 400)면 404 페이지 (#417, #421)
  const [notFoundThemeId, setNotFoundThemeId] = useState<string>();
  const [notFoundReviewKey, setNotFoundReviewKey] = useState<string>();

  const navigate = useNavigate();
  const { themeId, reviewId } = useParams();
  // 화면을 떠나거나 다른 테마로 바뀌면 일정 모달을 닫음. 안 닫으면 뒤로가기한 앞 화면에서 그대로 열림 (#501)
  useEffect(() => () => setScheduleWriteModal(prev => prev.isOpen ? { ...prev, isOpen: false } : prev), [themeId, setScheduleWriteModal]);
  const floatingBackdropClose = useBackdropClose(() => setIsFloatingButtonOpen(false));
  const scheduleBackdropClose = useBackdropClose(requestScheduleClose);
  const handleReviewNotFound = useCallback(() => setNotFoundReviewKey(`${themeId}/${reviewId}`), [themeId, reviewId]);
  const [resolvedThemeId, setResolvedThemeId] = useState(themeId);
  const requestGeneration = useRef(0);
  const currentThemeId = useRef(themeId);
  const themeDetail = resolvedThemeId === themeId ? themeDetailState : {};
  const setEditReviewData = useSetRecoilState(reviewStateFamily(themeDetail.themeId));

  // 로그인 상태 검증
  const isLoggedIn = useAuthSession();

  const { isMobile } = useDevice();

  useLayoutEffect(() => {
    currentThemeId.current = themeId;
    requestGeneration.current += 1;
    setThemeDetail({});
    setResolvedThemeId(themeId);
    return () => { requestGeneration.current += 1; };
  }, [themeId]);

  // 테마 상세 api 호출
  useEffect(() => {
    if (themeId == null) return;
    const requestedThemeId = themeId;
    let active = true;
    const generation = requestGeneration.current;
    const isCurrent = () => active && requestGeneration.current === generation && currentThemeId.current === requestedThemeId;
    async function fetchThemeDetail() {
      try {
        const detailRes = await getThemeDetailAPI(requestedThemeId);
        if (!isCurrent()) return;
        setThemeDetail(detailRes);
        setResolvedThemeId(themeId);
        // 앱 안에서 들어와도 주소를 직접 열 때(sharePreview)처럼 탭 제목을 테마 이름으로 (#600)
        if (detailRes.themeName) document.title = detailRes.themeName;
      } catch (err) {
        if (!isCurrent()) return;
        if (isAxiosError(err) && [400, 404].includes(err.response?.status ?? 0)) setNotFoundThemeId(requestedThemeId);
        console.error('테마 상세 api 호출 중 오류 발생: ', err);
      }
    }
    fetchThemeDetail();
    return () => { active = false; };
  }, [themeId]);

  // 수정 모달이 닫히면 다음 열기는 새 후기 작성으로
  useEffect(() => {
    if (!isModalOpen && editReviewId != null) setEditReviewId(null);
  }, [isModalOpen, editReviewId]);

  // 마이페이지 후기 카드 수정과 같은 방식으로 수정 모달을 연다
  const handleEditReview = (detail: ThemeReviewDetailResponse) => {
    if (themeDetail.themeId == null) return;
    setEditReviewData({
      ...detail,
      img: themeDetail.img || "",
      uiState: {
        checkedDate: detail.playedAt === null,
        checkedHint: detail.usedHint === null,
        checkedPeople: detail.minRecommendedHeadcount === null && detail.maxRecommendedHeadcount === null,
      },
    });
    setEditReviewId(detail.reviewId);
    setReviewWriteModal(true);
  };

  if (themeId != null && (notFoundThemeId === themeId || notFoundReviewKey === `${themeId}/${reviewId}`)) {
    return <NotFoundPage />;
  }

  return (
    <PageWrapper>
      {/* 돌아가기 버튼 */}
      {themeId != null && (
        <BackButtonWrapper>
          <BackButton type="button" aria-label="뒤로 가기" onClick={() => navigateBackWithinApp(navigate, getThemeDetailPath(themeId))}>
            <StyledLeftArrowIcon aria-hidden="true" focusable="false" />
          </BackButton>
        </BackButtonWrapper>
      )}

      {/* 콘텐츠 영역 */}
      <ContentWrapper>
        {/* 테마 카드 */}
        <ThemeOverviewCard themeData={themeDetail} />

        {/* 후기 상세 영역 */}
        <ReviewInfoSection themeId={themeId} reviewId={reviewId} reloadKey={reviewReloadKey} onEdit={themeDetail.themeId != null ? handleEditReview : undefined} onNotFound={handleReviewNotFound}/>
      </ContentWrapper>

      {/* 후기 작성 모달 */}
      {isModalOpen && (
        <ModalBackdrop>
          {editReviewId != null ? (
            <ReviewWriteModal
              key={editReviewId}
              themeData={themeDetail}
              reviewId={editReviewId}
              isEditMode={true}
              onUpdated={() => setReviewReloadKey((key) => key + 1)}
            />
          ) : (
            <ReviewWriteModal themeData={themeDetail}/>
          )}
        </ModalBackdrop>
      )}

      {/* 모바일 플러팅 액션 버튼 */}
      {isMobile && (
        isFloatingButtonOpen ? (
          <ModalBackdrop {...floatingBackdropClose}>
            <FloatingMenuWrapper>
              <InteractionButton {...pressable} onClick={() => openTrackedReservation(themeDetail)}>
                <StyledReservationIcon />
                <ButtonText>
                  예약하기
                </ButtonText>
              </InteractionButton>
              <InteractionButton {...pressable}
                onClick={() => {
                  if (isLoggedIn === null) return; // 로그인 확인 중엔 판단하지 않음 (#462)
                  if (!isLoggedIn) {
                    if (themeDetail.themeId != null) track('add_to_schedule', { theme_id: themeDetail.themeId, result: 'need_login' });
                    setIsLoginModalOpen(true);
                    return;
                  }
                  setScheduleWriteModal({ isOpen: true, mode: 'add', reservation: null });
                  setIsFloatingButtonOpen(false);
                }}>
                <StyledCalenderIcon />
                <ButtonText>
                  일정 추가하기
                </ButtonText>
              </InteractionButton>
              <InteractionButton {...pressable}
                onClick={() => {
                  if (isLoggedIn === null) return;
                  if (themeDetail.themeId == null) return; // 테마 정보 전엔 열지 않음. 늦게 오면 쓰던 후기가 지워짐 (#537)
                  if (themeDetail.themeId != null) {
                    track('review_write_start', { theme_id: themeDetail.themeId, result: isLoggedIn ? 'success' : 'need_login' });
                  }
                  if (!isLoggedIn) {
                    setIsLoginModalOpen(true);
                    return;
                  }
                  setReviewWriteModal(true);
                  setIsFloatingButtonOpen(false);
                }}>
                <StyledPencilIcon />
                <ButtonText>
                  후기 작성하기
                </ButtonText>
              </InteractionButton>
            </FloatingMenuWrapper>
            <FloatingButton {...pressable} aria-label="메뉴 닫기" onClick={() => setIsFloatingButtonOpen(prev => !prev)}>
              <StyledCloseIcon/>
            </FloatingButton>
          </ModalBackdrop>
          ) : (
          <FloatingButton {...pressable} aria-label="메뉴 열기" onClick={() => setIsFloatingButtonOpen(prev => !prev)}>
            <StyledMoreIcon/>
          </FloatingButton>
          )
      )}

      {/* 로그인 모달 */}
      <PopUpModal
        isOpen={isLoginModalOpen}
        message="로그인 후 사용할 수 있는 기능입니다."
        subMessage="로그인하시겠습니까?"
        confirmText="확인"
        cancelText="취소"
        onConfirm={() => { rememberLoginReturnPath(); navigate('/login'); }}
        onCancel={() => setIsLoginModalOpen(false)}
      />

      {/* 일정 관리 모달 */}
      {modalState.isOpen && (
        <ModalBackdrop {...scheduleBackdropClose}>
          <ScheduleModal themeId={themeId} />
        </ModalBackdrop>
      )}
    </PageWrapper>
  )
}

export default ReviewDetailPage;

// CSS
const PageWrapper = styled.div`
  margin-top: 5.625rem; // 헤더높이
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.875rem;

  @media (max-width: 768px) {
    position: relative;
  }
`;

const BackButtonWrapper = styled.div`
  width: 70rem;

  /* 태블릿: 2단(포스터 23.75rem + 정보 43.75rem)이 안 들어가 세로로 쌓으므로 정보 칸 폭에 맞춤 */
  @media (min-width: 769px) and (max-width: 1119px) {
    width: 43.75rem;
  }

  @media (max-width: 768px) {
    width: 90%;
  }
`;

const StyledLeftArrowIcon = styled(LeftArrowIcon)`
  width: 1.25rem;
  height: 1.25rem;
  fill: var(--RIU_Monochrome-500, #515467);
`;

const BackButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.625em;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--RIU_Monochrome-500, #515467);
  font-family: 'Pretendard-Medium';
  font-size: 1rem;
  line-height: normal;
`;

const ContentWrapper = styled.div`
  width: 70rem;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;

  @media (min-width: 769px) and (max-width: 1119px) {
    width: 43.75rem;
    flex-direction: column;
    gap: 1.25rem;

    /* 세로 배치에서 포스터 sticky가 아래 정보 위로 겹치지 않게 */
    & > :first-child {
      position: static;
    }
  }

  @media (max-width: 768px) {
    width: 90%;
    flex-direction: column;
    gap: 1.25rem;
  }
`;

const ModalBackdrop = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  z-index: 3500;
  width: 100vw;
  height: 100vh;
  height: 100dvh; // 주소창이 보일 때도 모달이 보이는 영역 가운데에 오도록
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
`;

const FloatingButton = styled.div`
  border-radius: 2.5rem;
  width: 3.125rem;
  height: 3.125rem;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.625rem;
  aspect-ratio: 1/1;
  background: var(--RIU_Primary-Gradient-02, linear-gradient(282deg, #5B6ACC 0%, #718FF2 100%));
  position: fixed;
  bottom: 1.25rem;
  right: 1.25rem;
`;

const StyledMoreIcon = styled(MoreIcon)`
  width: 1.25rem;
  height: 1.25rem;
  color: var(--RIU_Primary-0, #E8EAFF);
`;

const StyledCloseIcon = styled(CloseIcon)`
  width: 1.25rem;
  height: 1.25rem;
  color: var(--RIU_Primary-0, #E8EAFF);
`;

const FloatingMenuWrapper = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-end;
  gap: 0.625rem;
  position: fixed;
  bottom: 5rem;
  right: 1.25rem;
`;

const InteractionButton = styled.div`
  border-radius: 2.5rem;
  padding: 0rem 1.25rem;
  box-sizing: border-box;
  width: 9.375rem;
  height: 2.25rem;
  display: flex;
  align-items: center;
  gap: 0.625rem;
  background: var(--RIU_Monochrome-10, #F9F9FB);
`;

const ButtonText = styled.div`
  color: var(--RIU_Primary-200, #6680DF);
  font-family: Pretendard;
  font-size: 0.625rem;
  font-style: normal;
  font-weight: 700;
  line-height: 130%;
`;

const StyledReservationIcon = styled(ReservationIcon)`
  width: 0.625rem;
  height: 0.625rem;
`;
const StyledCalenderIcon = styled(CalenderIcon)`
  width: 0.625rem;
  height: 0.625rem;
`;
const StyledPencilIcon = styled(PencilIcon)`
  width: 0.625rem;
  height: 0.625rem;
  color: var(--RIU_Primary-80, #8DA3FF);
`;
