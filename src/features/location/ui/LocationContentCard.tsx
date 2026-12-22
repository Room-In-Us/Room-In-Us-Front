import { trackFavorite, trackThemeSelection } from '../../../shared/utils/analytics';
import { useState, useEffect, useRef, memo } from 'react';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import ThumbnailImg from '../../../shared/assets/images/common/thumbnailImg.png';
import AwardsIcon from '../../../shared/assets/icons/common/awards.svg?react';
import CautionIcon from '../../../shared/assets/icons/common/cautionIcon.svg?react';
import HeartIcon from '../../../shared/assets/icons/common/heart/heart_default.svg?react';
import HeartIcon2 from '../../../shared/assets/icons/common/heart/heart_hover.svg?react';
import HeartIcon3 from '../../../shared/assets/icons/common/heart/heart_active.svg?react';
import { formatNumberWithCommas } from '../../../shared/utils/formatUtils';
import { levelTextConversion, genreListConversion, satisfactionConversion } from '../../../shared/utils/dataUtils';
import { postThemeLikeAPI, deleteThemeLikeAPI } from '../../../features/like/api/themeLikeAPI';
import PopUpModal from '../../../shared/components/PopUpModal';
import useAuthSession from '../../../shared/hooks/useAuthSession';
import type { ThemeResponse } from '../../../shared/types/theme';
import { rememberLoginReturnPath } from '../../../shared/utils/loginReturnPath';
import { pressable } from '../../../shared/utils/pressable';

type LocationContentCardProps = {
  data: ThemeResponse;
  headCount: number;
  listName: string;
  listPosition: number;
  type: string;
};

function LocationContentCard({ data, headCount, type, listName, listPosition }: LocationContentCardProps) {
  const {
    themeId,
    awardsYear,
    img,
    satisfactionLevel,
    level,
    playTime,
    storeName,
    themeName,
    genreList,
    price,
    maxHeadcount,
    isLiked,
  } = data;

  // 로그인 상태 검증
  const isLoggedIn = useAuthSession();

  // state 관리
  const [imageUrl, setImageUrl] = useState(img);
  const [isHeartActive, setIsHeartActive] = useState(isLoggedIn ? isLiked : false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  // 찜 요청 중에는 다음 클릭을 받지 않아 POST·DELETE가 겹쳐 나가지 않게 한다 (ContentCard #540과 같게)
  const likePending = useRef(false);

  // navigate
  const navigate = useNavigate();

  // 이미지 로드 실패 시, 기본 썸네일로 변경
  useEffect(() => {
    if (!img) {
      setImageUrl(ThumbnailImg);
    } else {
      setImageUrl(img);
    }
  }, [img]);

  // 좋아요 상태 관리
  useEffect(() => {
    setIsHeartActive(isLoggedIn ? isLiked : false);
  }, [isLiked, isLoggedIn]);

  // 지역 목록 가격은 기준 인원 총액이므로 장르·숙련도 카드(ContentCard)와 같게 1인 가격·혼방가를 표기
  const isSoloPrice = type !== 'home' && headCount === 1;
  const perPersonPrice = type !== 'home' && price != null && headCount > 1 ? Math.round(price / headCount) : null;

  const handleImageError = () => {
    setImageUrl(ThumbnailImg);
  };

  const handleFavoriteClick = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    const adding = !isHeartActive;
    if (isLoggedIn === null) return; // 로그인 확인 중엔 판단하지 않음 (#462)
    if (!isLoggedIn) {
      trackFavorite(themeId, adding, 'need_login');
      setIsLoginModalOpen(true);
      return;
    }

    if (likePending.current) return;
    likePending.current = true;

    setIsHeartActive(adding);
    const sourcePage = typeof window === 'undefined' ? undefined : window.location?.pathname;
    const updateFavorite = adding ? postThemeLikeAPI : deleteThemeLikeAPI;
    // 실패하면 하트를 되돌린다
    void updateFavorite(themeId).then(
      () => trackFavorite(themeId, adding, 'success', sourcePage),
      () => { trackFavorite(themeId, adding, 'fail', sourcePage); setIsHeartActive(!adding); },
    ).finally(() => { likePending.current = false; });
  };

  return (
    <ContentWrapper {...pressable} onClick={() => {
      trackThemeSelection(data, listName, listPosition);
      navigate(`/theme/${themeId}`);
    }}>
      {/* 이미지 영역 */}
      <ImageSection $imgUrl={imageUrl}>
        {awardsYear && (
          <AwardsTag>
            <StyledAwards />
            {awardsYear}
          </AwardsTag>
        )}
        {/* 보이지 않는 img 태그 추가 (onError 감지용) */}
        <img src={imageUrl} alt="테마 이미지" onError={handleImageError} />
      </ImageSection>

      <ItemWrapper>
        <TagAndTitleWrapper>
          {/* 태그 영역 */}
          <TagSection>
            <ScoreTag>⭐&nbsp;&nbsp;&nbsp;{satisfactionConversion(satisfactionLevel)}</ScoreTag>
            <Tag>{levelTextConversion(level)}</Tag>
            <Tag>{playTime ? `${playTime}분` : '-'}</Tag>
          </TagSection>

          {/* 제목 영역 */}
          <TitleSection>
            <TitleWrapper>
              <CafeName>{storeName}</CafeName>
              <Title>{themeName}</Title>
            </TitleWrapper>
          </TitleSection>

          {/* 장르 영역 */}
          <GenreSection>
            {genreList && genreListConversion(genreList).map((genre, index) => <Tag key={index}>{genre}</Tag>)}
          </GenreSection>
        </TagAndTitleWrapper>

        {/* 가격 영역 */}
        <PriceSection>
          {price === null && maxHeadcount === null ? (
            <CautionWrapper type="priceCaution">
              <StyledCautionIcon />
              가격 정보 없음
            </CautionWrapper>
          ) : price === null && maxHeadcount !== null ? (
            headCount > maxHeadcount ? (
              <CautionWrapper type="headCountCaution">
                <StyledCautionIcon />
                {maxHeadcount}인까지 플레이 가능
              </CautionWrapper>
            ) : (
              <CautionWrapper type="priceCaution">
                <StyledCautionIcon />
                가격 정보 없음
              </CautionWrapper>
            )
          ) : price !== null && maxHeadcount === null ? (
            <CautionWrapper type="priceCaution">
              <StyledCautionIcon />
              가격 정보 없음
            </CautionWrapper>
          ) : (
            <PriceWrapper>
              {type === 'home' && '1인'}
              {isSoloPrice && '혼방가'}
              <Price>
                ₩ {formatNumberWithCommas(price ?? 0)} {type === 'home' && '~'}
              </Price>
              {perPersonPrice !== null && (
                <PerPersonPrice>(1인 ₩ {formatNumberWithCommas(perPersonPrice)})</PerPersonPrice>
              )}
            </PriceWrapper>
          )}

          {/* 하트 아이콘 영역 */}
          <HeartWrapper {...pressable}
            onClick={handleFavoriteClick}
          >
            {isHeartActive ? (
              <StyledHeartIcon3 />
            ) : (
              <>
                <StyledHeartIcon className="default" />
                <StyledHeartIcon2 className="hover" />
              </>
            )}
          </HeartWrapper>
        </PriceSection>
      </ItemWrapper>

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
    </ContentWrapper>
  );
}

// PropTypes 정의 (eslint 에러 방지)
LocationContentCard.propTypes = {
  data: PropTypes.object.isRequired,
  type: PropTypes.string.isRequired,
  headCount: PropTypes.number.isRequired,
  listName: PropTypes.string.isRequired,
  listPosition: PropTypes.number.isRequired,
};

export default memo(LocationContentCard);

// CSS
const ContentWrapper = styled.div`
  border-radius: 0.9375rem;
  padding: 0.625rem;
  box-sizing: border-box;
  width: 100%;
  height: 9rem;
  display: flex;
  gap: 0.625rem;
  align-items: flex-start;
  background: var(--RIU_Monochrome-10, #f9f9fb);
  cursor: pointer;
  transition: background 0.2s ease-in-out;

  &:hover {
    background: var(--RIU_Primary-0, #e8eaff);
  }
`;

const ImageSection = styled.div<{ $imgUrl: string }>`
  border-radius: 0.375rem;
  width: 7.875rem;
  min-width: 7.875rem;
  height: 7.875rem;
  display: flex;
  flex-direction: column;
  align-self: stretch;
  background-image: url(${(props) => props.$imgUrl});
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  position: relative;

  img {
    display: none;
  }
`;

const AwardsTag = styled.div`
  border: 1px solid var(--RIU_Monochrome-80, #a1a4b5);
  border-radius: 0.9375rem;
  padding: 0 0.6328125rem;
  box-sizing: border-box;
  margin: 0.375rem 0 0 0.375rem;
  width: fit-content;
  height: 1.125rem;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.25rem;
  background: var(--RIU_Monochrome-10, #f9f9fb);
  color: var(--RIU_Primary-80, #8da3ff);
  font-family: 'Pretendard-Bold';
  font-size: 0.625rem;
`;

const StyledAwards = styled(AwardsIcon)`
  width: 0.625rem;
`;

const ItemWrapper = styled.div`
  width: 100%;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
`;

const TagAndTitleWrapper = styled.div`
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
`;

const TagSection = styled.div`
  margin-top: 0;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.25rem;
`;

const ScoreTag = styled.div`
  border-radius: 0.1875rem;
  padding: 0 0.3rem;
  height: 1rem;
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--RIU_Primary-100, #718ff2);
  color: var(--RIU_Monochrome-10, #f9f9fb);
  font-family: 'Pretendard-Bold';
  font-size: 0.5rem;
`;

const Tag = styled.div`
  border-radius: 0.1875rem;
  padding: 0 0.3515625rem;
  height: 1rem;
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--RIU_Monochrome-20, #f0f0f4);
  color: var(--RIU_Monochrome-80, #a1a4b5);
  font-family: 'Pretendard-Medium';
  font-size: 0.5rem;
  transition: background 0.2s ease-in-out;

  ${ContentWrapper}:hover & {
    background: var(--RIU_Primary-20, #d0d8ff);
    color: var(--RIU_Primary-200, #6680df);
  }
`;

const TitleSection = styled.div`
  margin-top: 0.5rem;
  width: 100%;
  min-width: 0;
  display: flex;
  justify-content: space-between;
`;

const TitleWrapper = styled.div`
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
`;

const CafeName = styled.div`
  width: 100%;
  min-width: 0;
  color: var(--RIU_Primary-80, #8da3ff);
  font-family: 'Pretendard-Bold';
  font-size: 0.625rem;

  // 말줄임 표시
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
`;

const Title = styled.div`
  width: 100%;
  min-width: 0;
  color: var(--RIU_Primary-600, #303281);
  font-family: 'Pretendard-ExtraBold';
  font-size: 1rem;

  // 말줄임 표시
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  word-break: break-word;
`;

const HeartWrapper = styled.div`
  position: relative;
  width: 1.2rem;
  height: 1.2rem;
  flex-shrink: 0;

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    transition: opacity 0.2s ease-in-out;
  }

  .default {
    opacity: 1;
  }

  .hover {
    opacity: 0;
  }

  &:hover .default {
    opacity: 0;
  }

  &:hover .hover {
    opacity: 1;
  }
`;

const StyledHeartIcon = styled(HeartIcon)`
  width: 100%;
  height: 100%;
`;
const StyledHeartIcon2 = styled(HeartIcon2)`
  width: 100%;
  height: 100%;
`;
const StyledHeartIcon3 = styled(HeartIcon3)`
  width: 100%;
  height: 100%;
`;

const GenreSection = styled.div`
  margin-top: 0.3125rem;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

const PriceSection = styled.div`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const PriceWrapper = styled.div`
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.17578125rem;
  color: var(--RIU_Monochrome-80, #a1a4b5);
  font-family: 'Pretendard-SemiBold';
  font-size: 0.75rem;
  ${ItemWrapper}:hover & {
    color: var(--RIU_Primary-80, #8da3ff);
  }
`;

const CautionWrapper = styled.div<{ type: 'priceCaution' | 'headCountCaution' }>`
  border-radius: 1.875rem;
  padding: ${(props) => (props.type === 'headCountCaution' ? '0.125rem 0.5rem' : '0')};
  width: ${(props) => (props.type === 'headCountCaution' ? '70%' : 'auto')};
  display: flex;
  align-items: center;
  gap: 0.17578125rem;
  background-color: ${(props) =>
    props.type === 'headCountCaution' ? 'var(--RIU_Primary-500, #4648A7)' : 'transparent'};
  color: ${(props) =>
    props.type === 'headCountCaution' ? 'var(--RIU_Monochrome-10, #F9F9FB)' : 'var(--RIU_Monochrome-60, #C4C6D1)'};
  font-family: 'Pretendard-SemiBold';
  font-size: 0.75rem;
  line-height: normal;
`;

const StyledCautionIcon = styled(CautionIcon)`
  width: 0.75rem;
  height: 0.75rem;
`;

const Price = styled.div`
  flex-shrink: 0;
  white-space: nowrap;
  color: var(--RIU_Primary-80, #8da3ff);
  font-family: 'Pretendard-ExtraBold';
  font-size: 0.75rem;
`;

// 지역 카드는 글자 영역이 좁아 말줄임하면 1인 가격이 안 보이므로, 자리가 없으면 다음 줄로 내린다.
const PerPersonPrice = styled.div`
  white-space: nowrap;
`;
