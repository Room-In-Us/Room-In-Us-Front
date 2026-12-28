import { track } from '../../../../shared/utils/analytics';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components"
import { getThemeDetailAPI } from "../../../themeDetail/api/themeDetailAPI";
import DefaultThumbnail from '../../../../shared/assets/images/common/thumbnailImg.png';
import BlueStar from "../../../../shared/assets/icons/themeDetail/blueStar.svg?react";
import { createReviewInfoItems } from "../../model/reviewDataList";
import useDevice from "../../../../shared/hooks/useDevice";
import { formatDateToDot } from "../../../../shared/utils/dataUtils";
import Pen from '../../../../shared/assets/icons/myPage/pen.svg?react';
import Trash from '../../../../shared/assets/icons/reviewWrite/trashicon.svg?react';
import { deleteMyReviewAPI } from "../../api/myReviewAPI";
import PopUpModal from '../../../../shared/components/PopUpModal';
import { useSetRecoilState } from "recoil";
import { reviewStateFamily } from "../../../themeDetail/model/reviewAtom";
import { getReviewDetailAPI } from "../../../reviewDetail/api/reviewDetailAPI";
import More from './../../../../shared/assets/icons/common/more.svg?react';
import Share from './../../../../shared/assets/icons/themeDetail/shareIcon.svg?react';
import ReviewActionDropDown from "./ReviewActionDropDown";
import type { MyReviewListItem } from '../../api/types';
import type { EditableMyReview } from '../../model/reviewView';
import { pressable } from '../../../../shared/utils/pressable';

type ReviewCardProps = {
  data: MyReviewListItem;
  onDeleted: (reviewId: MyReviewListItem['reviewId']) => void;
  onEdit: (reviewData: EditableMyReview) => void;
  onEditStart?: (themeId: number, reviewId: number) => (() => boolean) | null;
};

export default function ReviewCard({ data, onDeleted, onEdit, onEditStart }: ReviewCardProps) {

  const { isMobile } = useDevice();
  const navigate = useNavigate();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleteSuccess, setIsDeleteSuccess] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const pressStart = useRef<{ x: number; y: number; menuOpen: boolean } | null>(null);

  const {
    reviewId,
    themeId,
    storeName,
    themeName,
    satisfactionLevel,
    reviewComment,
    playedAt,
    createdAt,
    isEscaped,
    usedHint,
    remainingTime,
    participantCnt,
    review
  } = data;
  const target = useMemo(() => ({ themeId, reviewId }), [themeId, reviewId]);
  const currentTarget = useRef<typeof target | null>(null);
  const editGeneration = useRef(0);
  const shareGeneration = useRef(0);
  const thumbnailGeneration = useRef(0);
  // 삭제 요청 중 연타로 DELETE가 두 번 나가지 않게 동기적으로 잠근다 (#461)
  const isDeleting = useRef(false);
  const [thumbnail, setThumbnail] = useState<{ target: typeof target; url: string | null }>({ target, url: null });
  const thumbnailUrl = thumbnail.target === target ? thumbnail.url : null;

  useLayoutEffect(() => {
    currentTarget.current = target;
    editGeneration.current += 1;
    shareGeneration.current += 1;
    thumbnailGeneration.current += 1;
    isDeleting.current = false;
    setThumbnail({ target, url: null });
    setIsOpen(false);
    setIsDeleteModalOpen(false);
    setIsDeleteSuccess(false);
    return () => {
      currentTarget.current = null;
      editGeneration.current += 1;
      shareGeneration.current += 1;
      thumbnailGeneration.current += 1;
    };
  }, [target]);

  const infoItems = createReviewInfoItems({
    review,
    participantCnt,
    usedHint,
    remainingTime,
    isEscaped
  });

  const setReviewData = useSetRecoilState(reviewStateFamily(themeId));

  useEffect(() => {
    if (!themeId) return;
    let active = true;
    const generation = ++thumbnailGeneration.current;
    const isCurrent = () => active && currentTarget.current === target && thumbnailGeneration.current === generation;

    getThemeDetailAPI(themeId)
      .then((themeData) => {
        if (!isCurrent()) return;
        setThumbnail({ target, url: themeData?.img || null });
      })
      .catch((error: unknown) => {
        if (!isCurrent()) return;
        console.error('썸네일 로딩 실패:', error);
        setThumbnail({ target, url: null });
      });
    return () => { active = false; };
  }, [themeId, target]);

  const getShareThumbnailUrl = async () => {
    if (thumbnailUrl) return thumbnailUrl;
    if (!themeId) return DefaultThumbnail;
    const generation = ++thumbnailGeneration.current;
    const isCurrent = () => currentTarget.current === target && thumbnailGeneration.current === generation;

    try {
      const themeData = await getThemeDetailAPI(themeId);
      if (!isCurrent()) return null;
      const nextThumbnailUrl = themeData?.img || DefaultThumbnail;
      setThumbnail({ target, url: nextThumbnailUrl });
      return nextThumbnailUrl;
    } catch (error) {
      if (!isCurrent()) return null;
      console.error('[ReviewCard] 공유용 썸네일 로딩 실패:', error);
      return DefaultThumbnail;
    }
  };

  const handleDelete = async () => {
    if (currentTarget.current !== target || isDeleting.current) return;
    isDeleting.current = true;
    setIsOpen(false);
    try {
      await deleteMyReviewAPI(themeId, reviewId);
      if (currentTarget.current !== target) return;
      // 성공 뒤에는 잠금을 풀지 않는다. 「삭제 완료」가 그려지기 전 클릭이 다시 DELETE를 보내지 않게.
      setIsDeleteSuccess(true);
    } catch (error) {
      if (currentTarget.current !== target) return;
      isDeleting.current = false;
      console.error('[ReviewCard] 후기 삭제 실패:', error);
      alert("삭제 중 오류가 발생했습니다.");
    }
  };

  // 이미지 로드 실패 시, 기본 썸네일로 변경 (ReservedCard와 같은 방식, #461)
  const handleImageError = () => {
    setThumbnail({ target, url: DefaultThumbnail });
  };

  const handleEdit = async () => {
    if (currentTarget.current !== target) return;
    const isCurrentParentEdit = onEditStart ? onEditStart(themeId, reviewId) : () => true;
    if (!isCurrentParentEdit) return;
    const generation = ++editGeneration.current;
    const isCurrent = () => currentTarget.current === target && editGeneration.current === generation && isCurrentParentEdit();
    setIsOpen(false);
    try {
      const themeData = await getThemeDetailAPI(themeId);
      if (!isCurrent()) return;
      const reviewDetail = await getReviewDetailAPI(themeId, reviewId);
      if (!isCurrent()) return;

      // null 상태 기반으로 토글 체크박스 상태 복원
      const uiState = {
        checkedDate: reviewDetail.playedAt === null,
        checkedHint: reviewDetail.usedHint === null,
        checkedPeople:
          reviewDetail.minRecommendedHeadcount === null &&
          reviewDetail.maxRecommendedHeadcount === null,
      };

      const mergedData = {
        ...reviewDetail,
        img: themeData.img || "",
        uiState,
      };

      setReviewData(mergedData);

      onEdit({
        ...mergedData,
        themeName: themeName,
        storeName: storeName,
      });
    } catch (error) {
      if (!isCurrent()) return;
      console.error("[ReviewCard] 후기 수정 모드 진입 실패:", error);
      alert("후기 정보를 불러오는 중 오류가 발생했습니다.");
    }
  };

  const handleShare = async () => {
    if (currentTarget.current !== target) return;
    const generation = ++shareGeneration.current;
    setIsOpen(false);
    const shareThumbnailUrl = await getShareThumbnailUrl();
    if (shareThumbnailUrl == null || currentTarget.current !== target || shareGeneration.current !== generation) return;
    // 목록 응답에는 추천 인원이 없어 후기 상세에서 받아 넘긴다. 상세 조회가 실패하면 목록 값으로 공유한다. (#500)
    const reviewDetail = await getReviewDetailAPI(themeId, reviewId).catch(() => null);
    if (currentTarget.current !== target || shareGeneration.current !== generation) return;

    track('review_share_start', { theme_id: data.themeId, entry_type: 'mypage' });
    navigate('/review/share', {
      state: {
        themeId: data.themeId,
        reviewData: {
          ...data,
          minRecommendedHeadcount: reviewDetail?.minRecommendedHeadcount,
          maxRecommendedHeadcount: reviewDetail?.maxRecommendedHeadcount,
          storeName,
          themeName,
          thumbnailUrl: shareThumbnailUrl,
          img: shareThumbnailUrl,
        },
      },
    });
  };

  const handleCardPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // 메뉴는 mousedown 에 닫히므로, 누르는 순간 열려 있었는지 기억해 둔다.
    pressStart.current = { x: e.clientX, y: e.clientY, menuOpen: isOpen };
  };

  // 모바일은 「후기 상세보기」 버튼이 없어 카드 탭으로 후기 상세 이동 (#358)
  const handleCardClick = (e: MouseEvent<HTMLDivElement>) => {
    const start = pressStart.current;
    pressStart.current = null;
    // 메뉴가 열려 있던 상태의 탭은 메뉴 닫기로만 처리
    if (!isMobile || isOpen || !start || start.menuOpen) return;
    // 스크롤·드래그로 손가락이 움직였으면 클릭으로 보지 않는다.
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) return;
    const clicked = e.target as Node;
    // 더보기 메뉴, 포털로 띄운 삭제 팝업 클릭은 제외
    if (!e.currentTarget.contains(clicked) || moreRef.current?.contains(clicked)) return;
    navigate(`/theme/${themeId}/review/${reviewId}`);
  };

  return (
    <Wrapper
      onPointerDown={handleCardPointerDown}
      onPointerCancel={() => { pressStart.current = null; }}
      onClick={handleCardClick}
    >
      <Img src={thumbnailUrl || DefaultThumbnail} onError={handleImageError} />

      {isMobile && (
        <MoreWrapper ref={moreRef}>
          <MoreIcon {...pressable} aria-label="더보기 메뉴" onClick={() => setIsOpen((v) => !v)} />

          <ReviewActionDropDown
            isOpen={isOpen}
            anchorRef={moreRef}
            onShare={handleShare}
            onEdit={handleEdit}
            onDelete={() => {
              setIsOpen(false);          
              setIsDeleteSuccess(false);  
              setIsDeleteModalOpen(true);  
            }}
            onClose={() => setIsOpen(false)}
          />
        </MoreWrapper>
      )}

      <ItemsBox>
        { !isMobile && (
        <>
          <RoomLocation>{storeName || '지점명'}</RoomLocation>
          <RoomTitleWrapper>
            <RoomTitle>{themeName || '테마명'}</RoomTitle>
            <StarRateBox>
              <StarIcon />
              <RateValue>{satisfactionLevel?.toFixed(1) || '0.0'}</RateValue>
            </StarRateBox>
          </RoomTitleWrapper>
        </>
        )}
        {isMobile && (
        <RoomInfoWrapper>
          <RoomLocation>{storeName || '지점명'}</RoomLocation>
          <RoomTitleWrapper>
            <RoomTitle>{themeName || '테마명'}</RoomTitle>
            <StarRateBox>
              <StarIcon />
              <RateValue>{satisfactionLevel?.toFixed(1) || '0.0'}</RateValue>
            </StarRateBox>
          </RoomTitleWrapper>
        </RoomInfoWrapper>
        )}
        <ReviewInfoBox>
        {infoItems.map((item, index) => {
          const IconComponent = item.icon;
          return (
            <ReviewInfo key={index}>
              <ReviewIcon><IconComponent /></ReviewIcon>
              { !isMobile && (
                <ReviewMenu>{item.label || '메뉴'}</ReviewMenu>
              )}
              <ReviewAnswer>{item.value || '-'}</ReviewAnswer>
            </ReviewInfo>
          );
        })}
        </ReviewInfoBox>
        <ReviewDetail>{reviewComment || '-'}</ReviewDetail>
        <DateBox>
          <Date>방문일자 : {formatDateToDot(playedAt) || '-'}</Date>
          <Date>작성일자 : {formatDateToDot(createdAt) || '-'}</Date>
        </DateBox>
        { !isMobile && (
          <BtnWrapper>
            <PrimaryBtnGroup>
              <Btn {...pressable}
                onClick={() => navigate(`/theme/${themeId}/review/${reviewId}`)}
              >
                <BtnText>후기 상세보기</BtnText>
              </Btn>
              <Btn {...pressable} onClick={handleShare}>
                <ShareIcon />
                <BtnText>후기 공유하기</BtnText>
              </Btn>
            </PrimaryBtnGroup>
            <ModifyBtn {...pressable} aria-label="후기 수정" onClick={handleEdit}><PenIcon /></ModifyBtn>
            <ModifyBtn {...pressable} aria-label="후기 삭제" onClick={() => setIsDeleteModalOpen(true)}><TrashIcon /></ModifyBtn>
          </BtnWrapper>
        )}
      </ItemsBox>
      <PopUpModal
        isOpen={isDeleteModalOpen}
        title={isDeleteSuccess ? "삭제 완료" : "후기 삭제"}
        message={isDeleteSuccess ? "후기가 삭제되었습니다." : "이 후기를 삭제하시겠습니까?"}
        subMessage={isDeleteSuccess ? null : "삭제 후에는 복구할 수 없습니다."}
        confirmText={isDeleteSuccess ? "확인" : "삭제"}
        cancelText={isDeleteSuccess ? null : "취소"}
        showCancel={!isDeleteSuccess}
        onConfirm={() => {
          if (currentTarget.current !== target) return;
          if (isDeleteSuccess) {
            setIsDeleteModalOpen(false);
            setIsDeleteSuccess(false);
            onDeleted(reviewId);
          } else {
            handleDelete();
          }
        }}
        onCancel={() => {
          if (currentTarget.current !== target) return;
          if (!isDeleteSuccess) setIsDeleteModalOpen(false);
        }}
      />
    </Wrapper>
  )
}

const Wrapper = styled.div`
  position: relative;
  display: flex;
  padding: 0.875em;
  align-items: flex-start;
  gap: 1.25em;
  border-radius: 0.625em;
  border: 1px solid var(--RIU_Monochrome-50, #D6D6DF);
  background: var(--RIU_Monochrome-10, #F9F9FB);

  @media (max-width: 768px) {
    flex-direction: column;
    gap: 0.625em;
  }
`;

// 포스터: 가로폭은 모든 카드가 같게(본문이 길어도 줄지 않게), 세로는 원본 비율
const Img = styled.img`
  flex-shrink: 0;
  width: 10em;
  height: auto;
  border-radius: 0.5625em;
  border: 0.75px solid #87ADB5;

  @media (max-width: 768px) {
    width: 8.75em;
  }
`;

const ItemsBox = styled.div`
  /* 본문 길이와 상관없이 카드 남은 폭을 채움 (별점이 오른쪽 끝에 오게) */
  flex: 1;
  align-self: stretch;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.625em;
  box-sizing: border-box;
`;

const RoomLocation = styled.div`
  color: var(--RIU_Monochrome-300, #696C7E);
  font-family: Pretendard-Bold;
  font-size: 0.875em;
  overflow-wrap: anywhere;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const RoomTitleWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
`;

const RoomInfoWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25em;
  width: 100%;
`;

const RoomTitle = styled.div`
  color: var(--RIU_Primary-500, #4648A7);
  font-family: Pretendard-ExtraBold;
  font-size: 1em;
  overflow-wrap: anywhere;
`;

const StarRateBox = styled.div`
  display: flex;
  align-items: center;
  gap: 0.25em;
`;

const StarIcon = styled(BlueStar)`
  display: flex;
  width: 1.25em;
  height: 1.25em;
  justify-content: center;
  align-items: center;

  @media (max-width: 768px) {
    width: 0.9375em;
    height: 0.9375em;
  }
`;

const RateValue = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  font-family: Pretendard-SemiBold;
  font-size: 1.125em;

  @media (max-width: 768px) {
    font-size: 1em;
  }
`;

const ReviewInfoBox = styled.div`
  display: flex;
  padding: 0.5em;
  gap: 0.5em;
  justify-content: space-between;
  align-items: flex-start;
  border-radius: 0.625em;
  background: var(--RIU_Monochrome-30, #E7E8ED);
`;

const ReviewInfo = styled.div`
  display: flex;
  width: 3.9375em;
  padding: 0.5em 0.625em;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 0.25em;
  border-radius: 0.25em;
  background: var(--RIU_Monochrome-10, #F9F9FB);
  box-sizing: border-box;

  @media (max-width: 768px) {
    width: 3em;
    height: 3em;
    padding: 0.25em 0.5em;
    gap: 0.125em;
  }
`;

const ReviewIcon = styled.div`
  display: flex;
  width: 1.5625em;
  height: 1.5625em;
  justify-content: center;
  align-items: center;
`;

const ReviewMenu = styled.div`
  color: var(--RIU_Monochrome-100, #818496);
  font-family: Pretendard-SemiBold;
  font-size: 0.5625rem;
`;

const ReviewAnswer = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  font-family: Pretendard-SemiBold;
  font-size: 0.625em;

  @media (max-width: 768px) {
    font-size: 0.5rem;
    white-space: nowrap; // 3em 칸에서 「70분 남김」이 두 줄로 쪼개지지 않게 (#529)
  }
`;

const ReviewDetail = styled.div`
  color: var(--RIU_Monochrome-400, #616277);
  font-family: Pretendard-Medium;
  font-size: 0.875em;
  /* 테마 상세 후기 목록과 같은 줄 간격 (#673) */
  line-height: 150%;
  white-space: pre-line;
  overflow-wrap: anywhere;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const DateBox = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25em;
`;

const Date = styled.div`
  color: var(--RIU_Monochrome-90, #9192A5);
  font-family: Pretendard-Medium;
  font-size: 0.75em;

  @media (max-width: 768px) {
    font-size: 0.625em;
  }
`;

const BtnWrapper = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  align-self: stretch;
`;

const PrimaryBtnGroup = styled.div`
  display: flex;
  flex: 1;
  gap: 0.625rem;
`;

const Btn = styled.div`
  display: flex;
  flex: 1;
  height: 2.5em;
  padding: 0.875em 0em;
  justify-content: center;
  align-items: center;
  gap: 0.625em;
  border-radius: 2.5em;
  background: var(--RIU_Primary-0, #E8EAFF);
  box-sizing: border-box;
  cursor: pointer;
`;

const BtnText = styled.div`
  color: var(--RIU_Primary-100, #718FF2);
  font-family: Pretendard-Bold;
  font-size: 0.875em;
`;

const ShareIcon = styled(Share)`
  display: flex;
  width: 1rem;
  height: 1rem;
  justify-content: center;
  align-items: center;
`;

const ModifyBtn = styled.div`
  display: flex;
  width: 2.5em;
  height: 2.5em;
  padding: 0.875em 0;
  justify-content: center;
  align-items: center;
  gap: 0.625em;
  border-radius: 2.5em;
  border: 1px solid var(--RIU_Monochrome-80, #A1A4B5);
  background: var(--RIU_Monochrome-10, #F9F9FB);
  box-sizing: border-box;
  cursor: pointer;
`;

const PenIcon = styled(Pen)`
  display: flex;
  width: 1.25em;
  height: 1.25em;
  justify-content: center;
  align-items: center;

  path {
    fill: #717486;
  }
`;

const TrashIcon = styled(Trash)`
  display: flex;
  width: 1.75em;
  height: 1.75em;
  justify-content: center;
  align-items: center;
  object-fit: contain;

  path {
    fill: #717486;
  }
`;

const MoreWrapper = styled.div`
  position: absolute;
  top: 0.875em; 
  right: 0.875em; 
`;

const MoreIcon = styled(More)`
  display: flex;
  width: 1rem;
  height: 1rem;
  justify-content: center;
  align-items: center;
  box-sizing: border-box;
  cursor: pointer;

  path {
    fill: #717486;
  }
`;
