import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import styled from 'styled-components';
import RatingStar from '../../../shared/assets/icons/themeDetail/ratingStar.svg?react';
import EvalutionIcon from '../../../shared/assets/icons/themeDetail/reviewEvalutionIcon.svg?react';
import MemberIcon from '../../../shared/assets/icons/themeDetail/reviewMemberIcon.svg?react';
import EscapeIcon from '../../../shared/assets/icons/themeDetail/reviewEscapeIcon.svg?react';
import HintIcon from '../../../shared/assets/icons/themeDetail/reviewHintIcon.svg?react';
import TimeIcon from '../../../shared/assets/icons/themeDetail/reviewTimeIcon.svg?react';
import { reviewEnumConversion, convertTimeToMinutes, formatDateToDot, mapReviewRecommendedHeadcount } from '../../../shared/utils/dataUtils';
import { failOptions } from '../../review/modal/reviewDataList';
import PlayMemberSection from './PlayMemberSection';
import SignificantSection from './SignificantSection';
import StarRatingSection from './StarRatingSection';
import RangeItem from '../../review/ui/RangeItem';
import PropTypes from 'prop-types';
import { isAxiosError } from 'axios';
import { getReviewDetailAPI } from '../api/reviewDetailAPI';
import { getMemberInfoAPI } from '../../auth/api/memberAPI';
import useAuthSession from '../../../shared/hooks/useAuthSession';
import type { ThemeReviewDetailPathParam, ThemeReviewDetailResponse } from '../api/types';

type ReviewInfoSectionProps = {
  themeId?: ThemeReviewDetailPathParam;
  reviewId?: ThemeReviewDetailPathParam;
  // 바뀌면 후기 상세를 다시 조회한다 (수정 저장 후)
  reloadKey?: number;
  onEdit?: (review: ThemeReviewDetailResponse) => void;
  // 없는 후기(조회 404, 숫자 아닌 번호는 400)일 때 (#417, #421)
  onNotFound?: () => void;
};
type ReviewDetailView = ThemeReviewDetailResponse | { [Field in keyof ThemeReviewDetailResponse]?: never };

function ReviewInfoSection({ themeId, reviewId, reloadKey, onEdit, onNotFound }: ReviewInfoSectionProps) {
  const [reviewDataState, setReviewData] = useState<ReviewDetailView>({});
  const [resolvedTarget, setResolvedTarget] = useState({ themeId, reviewId });
  const requestGeneration = useRef(0);
  const currentTarget = useRef({ themeId, reviewId });
  const reviewData = resolvedTarget.themeId === themeId && resolvedTarget.reviewId === reviewId ? reviewDataState : {};
  const escapeState =
    reviewData?.isEscaped === true ? '탈출 성공' : reviewData?.isEscaped === false ? '탈출 실패' : '-';
  const lockRatio = reviewData.lockRatio;
  const hasValidLockRatio = typeof lockRatio === 'number' && Number.isFinite(lockRatio)
    && lockRatio >= 0 && lockRatio <= 10;
  const isLoggedIn = useAuthSession();
  const [myMemberId, setMyMemberId] = useState<number | null>(null);
  // 내 후기일 때만 수정 버튼 노출 (#365). 비로그인·조회 실패면 숨김
  const isMyReview = isLoggedIn === true && myMemberId != null && reviewData.memberId === myMemberId;

  useEffect(() => {
    if (isLoggedIn !== true) return;
    let active = true;
    getMemberInfoAPI()
      .then((member) => { if (active) setMyMemberId(member.memberId ?? null); })
      .catch(() => { if (active) setMyMemberId(null); });
    return () => { active = false; };
  }, [isLoggedIn]);

  useLayoutEffect(() => {
    currentTarget.current = { themeId, reviewId };
    requestGeneration.current += 1;
    setReviewData({});
    setResolvedTarget({ themeId, reviewId });
    return () => { requestGeneration.current += 1; };
  }, [themeId, reviewId]);

  // 후기 상세 api 호출
  useEffect(() => {
    if (themeId == null || reviewId == null) return;
    const requestedThemeId = themeId;
    const requestedReviewId = reviewId;
    let active = true;
    const generation = requestGeneration.current;
    const isCurrent = () => active && requestGeneration.current === generation
      && currentTarget.current.themeId === requestedThemeId && currentTarget.current.reviewId === requestedReviewId;
    async function fetchReviewDetail() {
      try {
        const detailRes = await getReviewDetailAPI(requestedThemeId, requestedReviewId);
        if (!isCurrent()) return;
        setReviewData(detailRes);
        setResolvedTarget({ themeId, reviewId });
      } catch (err) {
        if (!isCurrent()) return;
        if (isAxiosError(err) && [400, 404].includes(err.response?.status ?? 0)) onNotFound?.();
        console.error('테마 상세 api 호출 중 오류 발생: ', err);
      }
    }
    fetchReviewDetail();
    return () => { active = false; };
  }, [themeId, reviewId, reloadKey, onNotFound]);

  return (
    <ComponentWrapper>
      {/* 리뷰 총평 */}
      <SectionWrapper>
        <TitleRow>
          <SectionTitle>리뷰 총평</SectionTitle>
          {isMyReview && onEdit && reviewData.reviewId != null && (
            <EditButton type="button" onClick={() => onEdit(reviewData as ThemeReviewDetailResponse)}>후기 수정</EditButton>
          )}
        </TitleRow>
        <Divider />
        <RatingWrapper>
          <StyledRatingStar />
          <Rating>
            {typeof reviewData.satisfactionLevel === 'number' && !isNaN(reviewData.satisfactionLevel)
              ? `${
                  Number.isInteger(reviewData.satisfactionLevel)
                    ? reviewData.satisfactionLevel
                    : reviewData.satisfactionLevel.toFixed(1)
                }/5`
              : '-'}
          </Rating>
        </RatingWrapper>
        <SummaryWrapper>
          <SummaryCard>
            <StyledEvautionIcon />
            <SummaryTextWrapper>
              <SummaryTitle>총평</SummaryTitle>
              <SummaryText>{reviewEnumConversion(reviewData.review)}</SummaryText>
            </SummaryTextWrapper>
          </SummaryCard>
          <SummaryCard>
            <StyledMemberIcon />
            <SummaryTextWrapper>
              <SummaryTitle>플레이 인원</SummaryTitle>
              <SummaryText>
                {Array.isArray(reviewData.participantList) ? `${reviewData.participantList.length}인` : '-'}
              </SummaryText>
            </SummaryTextWrapper>
          </SummaryCard>
          <SummaryCard>
            <StyledEscapeIcon />
            <SummaryTextWrapper>
              <SummaryTitle>탈출 여부</SummaryTitle>
              <SummaryText>{escapeState}</SummaryText>
            </SummaryTextWrapper>
          </SummaryCard>
          <SummaryCard>
            <StyledHintIcon />
            <SummaryTextWrapper>
              <SummaryTitle>힌트 사용</SummaryTitle>
              <SummaryText>
                {reviewData.usedHint === null || reviewData.usedHint === undefined
                  ? '-'
                  : `${reviewData.usedHint}개 사용`}
              </SummaryText>
            </SummaryTextWrapper>
          </SummaryCard>
          <SummaryCard>
            <StyledTimeIcon />
            <SummaryTextWrapper>
              <SummaryTitle>남긴 시간</SummaryTitle>
              <SummaryText>
                {reviewData.isEscaped === true ? convertTimeToMinutes(reviewData.remainingTime) : '-'}
              </SummaryText>
            </SummaryTextWrapper>
          </SummaryCard>
        </SummaryWrapper>
        <ReviewDescription>{reviewData.reviewComment}</ReviewDescription>
        <ReviewPostDate>{formatDateToDot(reviewData.createdAt)}</ReviewPostDate>
      </SectionWrapper>

      {/* 방문 일자 */}
      <RowSectionWrapper>
        <SectionTitle>방문 일자</SectionTitle>
        <VisitDate>{formatDateToDot(reviewData.playedAt)}</VisitDate>
      </RowSectionWrapper>

      {/* 플레이 인원 */}
      {reviewData.participantList && <PlayMemberSection participantList={reviewData.participantList} />}

      {/* 탈출 여부 */}
      <RowSectionWrapper>
        <SectionTitle>탈출 여부</SectionTitle>
        <EscapeWrapper>
          <EscapeTextWrapper>
            <EscapeResult>
              {reviewData.isEscaped === true ? '성공' : reviewData.isEscaped === false ? '실패' : '-'}
            </EscapeResult>
            {reviewData.isEscaped === false && reviewData.failReason && (
              <EscapeFailureReason>(원인: {failOptions.find(option => option.value === reviewData.failReason)?.label ?? reviewData.failReason})</EscapeFailureReason>
            )}
          </EscapeTextWrapper>
          {reviewData.hasViewedEnding && (
            <EscapeEndingTag>
              <EscapeTagText>엔딩 열람</EscapeTagText>
            </EscapeEndingTag>
          )}
        </EscapeWrapper>
      </RowSectionWrapper>

      {/* 추천 인원 수 */}
      <RowSectionWrapper>
        <SectionTitle>추천 인원 수</SectionTitle>
        <VisitDate>{mapReviewRecommendedHeadcount(reviewData.minRecommendedHeadcount, reviewData.maxRecommendedHeadcount).replace('명', '인')}</VisitDate>
      </RowSectionWrapper>

      {/* 특이사항 */}
      {reviewData.reviewTagList && reviewData.reviewTagList.length > 0 && (
        <SignificantSection tagList={reviewData.reviewTagList} />
      )}

      {/* 장치/자물쇠 비율 */}
      <SectionWrapper>
        <TitleWrapper>
          <SectionTitle>장치/자물쇠 비율</SectionTitle>
          <RatioText>
            {hasValidLockRatio ? `${10 - lockRatio}:${lockRatio}` : '-'}
          </RatioText>
        </TitleWrapper>
        <Divider />
        <RangeWrapper>
          {hasValidLockRatio && <RangeItem disabled={false} onChange={() => {}} value={(10 - lockRatio) * 10} />}
        </RangeWrapper>
      </SectionWrapper>

      {/* 난이도 */}
      <StarRatingSection type="난이도" rating={reviewData.level} comment={reviewData.levelComment} />

      {/* 공포도 */}
      <StarRatingSection type="공포도" rating={reviewData.horrorLevel} comment={reviewData.horrorComment} />

      {/* 활동성 */}
      <StarRatingSection
        type="활동성"
        rating={reviewData.activityLevel}
        comment={reviewData.activityComment}
        recommendedCloth={reviewData.recommendedCloth}
      />

      {/* 스토리 */}
      <StarRatingSection type="스토리" rating={reviewData.storyLevel} comment={reviewData.storyComment} />

      {/* 인테리어 */}
      <StarRatingSection type="인테리어" rating={reviewData.interiorLevel} comment={reviewData.interiorComment} />

      {/* 신고 영역 */}
      {/* <ReportWrapper>
        <ReportText>이 후기에 문제가 있나요?</ReportText>
        <ReportButton>후기 신고하기</ReportButton>
      </ReportWrapper> */}
    </ComponentWrapper>
  );
}

// PropTypes 정의 (eslint 에러 방지)
ReviewInfoSection.propTypes = {
  themeId: PropTypes.number.isRequired,
  reviewId: PropTypes.number.isRequired,
};

export default ReviewInfoSection;

// CSS
const ComponentWrapper = styled.div`
  width: 43.75rem;
  height: 54rem;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.25rem;
  flex-shrink: 0;
  overflow: auto;

  &::-webkit-scrollbar {
    width: 8px;
    height: 8px;
    background: none;
  }
  &:hover::-webkit-scrollbar-thumb {
    border-radius: 30px;
    background-color: #8da3ff;
  }

  @media (max-width: 768px) {
    margin-bottom: 1.875rem;
    width: 100%;
    height: auto;
  }
`;

const SectionWrapper = styled.div`
  border-radius: 0.625rem;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
  align-self: stretch;
  background: var(--RIU_Monochrome-10, #f9f9fb);

  @media (max-width: 768px) {
    padding: 1rem;
    gap: 0.75rem;
  }
`;

const SectionTitle = styled.div`
  color: var(--RIU_Primary-100, #718ff2);
  text-align: center;
  font-family: 'Pretendard-Bold';
  font-size: 1rem;
  line-height: normal;

  @media (max-width: 768px) {
    font-size: 0.875rem;
  }
`;

const TitleRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  align-self: stretch;
`;

const EditButton = styled.button`
  padding: 0.375rem 0.875rem;
  border: none;
  border-radius: 2.5rem;
  background: var(--RIU_Primary-0, #e8eaff);
  color: var(--RIU_Primary-100, #718ff2);
  font-family: 'Pretendard-Bold';
  font-size: 0.875rem;
  cursor: pointer;

  @media (max-width: 768px) {
    font-size: 0.75rem;
  }
`;

const Divider = styled.hr`
  border: none;
  margin: 0;
  width: 100%;
  height: 0.0625rem;
  background: #c4c6d1;
`;

const RatingWrapper = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.625rem;
  align-self: stretch;

  @media (max-width: 768px) {
    gap: 0.25rem;
  }
`;

const StyledRatingStar = styled(RatingStar)`
  width: 1.875rem;
  height: 1.875rem;

  @media (max-width: 768px) {
    width: 1.25rem;
    height: 1.25rem;
  }
`;

const Rating = styled.div`
  color: var(--RIU_Monochrome-500, #515467)
  font-family: 'Pretendard-SemiBold';
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 140%;

  @media (max-width: 768px) {
    font-size: 1.125rem;
  }
`;

const SummaryWrapper = styled.div`
  border-radius: 0.625rem;
  padding: 0.5rem;
  box-sizing: border-box;
  display: flex;
  justify-content: space-between;
  align-items: center;
  align-self: stretch;
  background: var(--RIU_Monochrome-30, #e7e8ed);
`;

const SummaryCard = styled.div`
  border-radius: 0.25rem;
  background: var(--RIU_Monochrome-10, #f9f9fb);
  padding: 0.25rem 0.75rem;
  box-sizing: border-box;
  width: 7.1875rem;
  height: 3.4375rem;
  display: flex;
  align-items: center;
  gap: 0.625rem;

  @media (max-width: 768px) {
    padding: 0.25rem 0.75rem;
    width: 19%;
    height: 4.375rem;
    flex-direction: column;
    gap: 0.25rem;
  }
`;

const StyledEvautionIcon = styled(EvalutionIcon)`
  width: 1.875rem;
  height: 1.875rem;

  @media (max-width: 768px) {
    width: 1.5625rem;
    height: 1.5625rem;
  }
`;
const StyledMemberIcon = styled(MemberIcon)`
  width: 1.875rem;
  height: 1.875rem;

  @media (max-width: 768px) {
    width: 1.5625rem;
    height: 1.5625rem;
  }
`;
const StyledEscapeIcon = styled(EscapeIcon)`
  width: 1.875rem;
  height: 1.875rem;

  @media (max-width: 768px) {
    width: 1.5625rem;
    height: 1.5625rem;
  }
`;
const StyledHintIcon = styled(HintIcon)`
  width: 1.875rem;
  height: 1.875rem;

  @media (max-width: 768px) {
    width: 1.5625rem;
    height: 1.5625rem;
  }
`;
const StyledTimeIcon = styled(TimeIcon)`
  width: 1.875rem;
  height: 1.875rem;

  @media (max-width: 768px) {
    width: 1.5625rem;
    height: 1.5625rem;
  }
`;

const SummaryTextWrapper = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: 0.125rem;

  @media (max-width: 768px) {
    gap: 0.125rem;
  }
`;

const SummaryTitle = styled.div`
  color: var(--RIU_Monochrome-100, #818496);
  font-family: 'Pretendard-SemiBold';
  font-size: 0.625rem;
  line-height: 140%;

  @media (max-width: 768px) {
    width: 100%;
    text-align: center;
    font-size: 0.42rem;
  }
`;

const SummaryText = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  font-family: 'Pretendard-SemiBold';
  font-size: 0.75rem;
  line-height: 140%;

  @media (max-width: 768px) {
    width: 100%;
    text-align: center;
    font-size: 0.42rem;
  }
`;

const ReviewDescription = styled.div`
  color: var(--RIU_Monochrome-400, #616277);
  font-family: 'Pretendard-Medium';
  font-size: 0.875rem;
  line-height: 150%;
  white-space: pre-line;
  overflow-wrap: anywhere;

  @media (max-width: 768px) {
    font-size: 0.75rem;
  }
`;

const ReviewPostDate = styled.div`
  color: var(--RIU_Monochrome-90, #9192a5);
  font-family: 'Pretendard-Medium';
  font-size: 0.75rem;
  line-height: 140%;

  @media (max-width: 768px) {
    font-size: 0.625rem;
  }
`;

const RowSectionWrapper = styled.div`
  border-radius: 0.625rem;
  padding: 1.25rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  align-self: stretch;
  background: var(--RIU_Monochrome-10, #f9f9fb);
`;

const VisitDate = styled.div`
  color: var(--RIU_Monochrome-400, #616277);
  font-family: 'Pretendard-Medium';
  font-size: 0.875rem;
  line-height: 150%;

  @media (max-width: 768px) {
    font-size: 0.75rem;
  }
`;

const EscapeWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.625rem;
`;

const EscapeTextWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.3125rem;
`;

const EscapeResult = styled.div`
  color: var(--RIU_Monochrome-400, #616277);
  font-family: 'Pretendard-Bold';
  font-size: 0.875rem;
  line-height: 150%;

  @media (max-width: 768px) {
    font-size: 0.75rem;
  }
`;

const EscapeFailureReason = styled.div`
  color: var(--RIU_Monochrome-400, #616277);
  font-family: 'Pretendard-Medium';
  font-size: 0.875rem;
  line-height: 150%;

  @media (max-width: 768px) {
    font-size: 0.75rem;
  }
`;

const EscapeEndingTag = styled.div`
  border: 1px solid var(--RIU_Primary-100, #718ff2);
  border-radius: 0.25rem;
  padding: 0.25rem 0.5rem;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.625rem;
`;

const EscapeTagText = styled.div`
  color: var(--RIU_Primary-100, #718ff2);
  font-family: 'Pretendard-Medium';
  font-size: 0.75rem;
  line-height: 150%;

  @media (max-width: 768px) {
    font-size: 0.625rem;
  }
`;

// const ReportWrapper = styled.div`
//   width: 100%;
//   display: flex;
//   justify-content: space-between;
//   align-items: center;
// `;

// const ReportText = styled.div`
//   color: var(--RIU_Monochrome-400, #616277);
//   font-family: 'Pretendard-Medium';
//   font-size: 0.875rem;
//   line-height: 150%;

//   @media (max-width: 768px) {
//     font-size: 0.75rem;
//   }
// `;

// const ReportButton = styled.div`
//   color: var(--RIU_Primary-100, #718FF2);
//   font-family: 'Pretendard-Bold';
//   font-size: 0.875rem;
//   line-height: 150%;
//   text-decoration-line: underline;
//   text-decoration-style: solid;
//   text-decoration-skip-ink: auto;
//   text-decoration-thickness: auto;
//   text-underline-offset: auto;
//   text-underline-position: from-font;
//   cursor: pointer;

//   @media (max-width: 768px) {
//     font-size: 0.75rem;
//   }
// `;

const TitleWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  align-self: stretch;
`;

const RatioText = styled.div`
  color: var(--RIU_Monochrome-400, #616277);
  font-family: 'Pretendard-Bold';
  font-size: 0.875rem;
  line-height: 150%;

  @media (max-width: 768px) {
    font-size: 0.75rem;
  }
`;

const RangeWrapper = styled.div`
  width: 100%;
  height: 9.1875rem;
  display: flex;
  align-items: center;
  cursor: default;
  * {
    cursor: default !important;
  }

  @media (max-width: 768px) {
    height: 3.875rem;
  }
`;
