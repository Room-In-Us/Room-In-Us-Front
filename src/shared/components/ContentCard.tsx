import { trackFavorite, trackThemeSelection } from '../utils/analytics';
import { useState, useEffect, useRef, memo } from 'react';
import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import PropTypes from 'prop-types';
import ThumbnailImg from '../assets/images/common/thumbnailImg.png';
import AwardsIcon from '../assets/icons/common/awards.svg?react';
import CautionIcon from '../assets/icons/common/cautionIcon.svg?react';
import HeartIcon from '../assets/icons/common/heart/heart_default.svg?react';
import HeartIcon2 from '../assets/icons/common/heart/heart_hover.svg?react';
import HeartIcon3 from '../assets/icons/common/heart/heart_active.svg?react';
import { formatNumberWithCommas } from '../utils/formatUtils';
import { levelTextConversion, genreListConversion, satisfactionConversion } from '../utils/dataUtils';
import useDevice from '../hooks/useDevice';
import { postThemeLikeAPI, deleteThemeLikeAPI } from '../../features/like/api/themeLikeAPI';
import PopUpModal from './PopUpModal';
import useAuthSession from '../hooks/useAuthSession';
import { scheduleModalState } from '../../features/schedule/modal/scheduleAtom';
import { useSetRecoilState } from 'recoil';
import type { ThemeResponse } from '../types/theme';
import { rememberLoginReturnPath } from '../utils/loginReturnPath';
import { pressable } from '../utils/pressable';

type ContentCardProps = {
  data: ThemeResponse;
  headCount: number;
  listName: string;
  listPosition: number;
  type?: string;
  onUnlike?: (themeId: ThemeResponse['themeId'], request: Promise<unknown>) => void;
  onLikeChange?: (themeId: ThemeResponse['themeId'], isLiked: boolean) => void;
};

function ContentCard({ data, headCount, type, onUnlike, onLikeChange, listName, listPosition }: ContentCardProps) {
  const {
    themeId,
    locationName,
    awardsYear,
    img,
    satisfactionLevel,
    level,
    playTime,
    storeName,
    themeName,
    genreList,
    maxHeadcount,
    isLiked,
  } = data;
  // 0원은 상세 가격표(#516)처럼 가격 없음으로 본다 (#540)
  const price = data.price != null && data.price > 0 ? data.price : null;

  // 로그인 상태 검증
  const isLoggedIn = useAuthSession();

  // state 관리
  const [imageUrl, setImageUrl] = useState(img);
  const [isHeartActive, setIsHeartActive] = useState(isLoggedIn ? isLiked : false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  // 찜 요청 중에는 다음 클릭을 받지 않아 POST·DELETE가 겹쳐 나가지 않게 한다 (#540)
  const likePending = useRef(false);
  const setScheduleModalState = useSetRecoilState(scheduleModalState);

  // navigate
  const navigate = useNavigate();

  // 반응형 함수
  const { isMobile } = useDevice();

  // 가격 정보 표시 타입
  const showPerPerson = type === 'home' || type === 'search';

  // 목록 카드는 price가 기준 인원 총액이므로, 2인 이상이면 1인당 가격을 함께 표기
  // 목록 카드에서 1인 기준 가격은 혼방가(혼자 방탈출)로 표기
  const isSoloPrice = !showPerPerson && headCount === 1;
  const perPersonPrice = !showPerPerson && price != null && headCount > 1 ? Math.round(price / headCount) : null;

  // 이미지 로드 실패 시, 기본 썸네일로 변경
  useEffect(() => {
    if (!img) {
      setImageUrl(ThumbnailImg);
    } else {
      setImageUrl(img);
    }
  }, [img]);
  const handleImageError = () => {
    setImageUrl(ThumbnailImg);
  };

  // 좋아요 상태 관리
  useEffect(() => {
    setIsHeartActive(isLoggedIn ? isLiked : false);
  }, [isLiked, isLoggedIn]);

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
    const request = updateFavorite(themeId);
    // 성공하면 목록 데이터에도 반영해 페이지를 넘겼다 와도 하트가 유지되게 하고, 실패하면 되돌린다 (#540)
    void request.then(
      () => { trackFavorite(themeId, adding, 'success', sourcePage); onLikeChange?.(themeId, adding); },
      () => { trackFavorite(themeId, adding, 'fail', sourcePage); setIsHeartActive(!adding); },
    ).finally(() => { likePending.current = false; });
    if (!adding) onUnlike?.(themeId, request);
  };

  return (
    <ContentWrapper {...pressable} 
      onClick={() => {
        setScheduleModalState({
          isOpen: false,
          mode: 'add',
          reservation: null,
        });

        trackThemeSelection(data, listName, listPosition);
        navigate(`/theme/${themeId}`);
      }}
    >
      {/* 이미지 영역 */}
      <ImageSection $imgUrl={imageUrl}>
        {locationName?.trim() && <LocationTag>{locationName}</LocationTag>}
        {awardsYear && <AwardsTag><StyledAwards/>{awardsYear}</AwardsTag>}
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
            {!isMobile && (
              <>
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
              </>
            )}
          </TitleSection>

          {/* 장르 영역 */}
          <GenreSection>
            {genreList &&
              genreListConversion(genreList).map((genre: string, index: number) => (
                <Tag key={index}>{genre}</Tag>
            ))}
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
              {showPerPerson && '1인'}
              {isSoloPrice && '혼방가'}
              <Price>₩ {formatNumberWithCommas(price ?? 0)} {showPerPerson && '~'}</Price>
              {perPersonPrice !== null && (
                <PerPersonPrice>(1인 ₩ {formatNumberWithCommas(perPersonPrice)})</PerPersonPrice>
              )}
            </PriceWrapper>
          )}
          {isMobile && (
              <>
                {/* 모바일 하트 아이콘 영역 */}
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
              </>
            )}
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
  )
}

// PropTypes 정의 (eslint 에러 방지)
ContentCard.propTypes = {
  data: PropTypes.object.isRequired,
  type: PropTypes.string,
  headCount: PropTypes.number.isRequired,
  listName: PropTypes.string.isRequired,
  listPosition: PropTypes.number.isRequired,
  onUnlike: PropTypes.func,
  onLikeChange: PropTypes.func,
};

export default memo(ContentCard);

// CSS
const ContentWrapper = styled.div`
  border-radius: 0.9375rem;
  padding: 0.84375rem;
  box-sizing: border-box;
  width: 16.5625rem;
  height: 28.125rem;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  background: var(--RIU_Monochrome-10, #F9F9FB);
  cursor: pointer;
  transition: background 0.2s ease-in-out;

  &:hover {
    background: var(--RIU_Primary-0, #E8EAFF);
  }

  @media (max-width: 1024px) {
    padding: 0.703125rem;
    width: 21.1875rem;
    height: 21.09375rem;
  }
  @media (max-width: 768px) {
    padding: 0.625rem;
    width: 20.9375rem;
    height: 10rem;
    flex-direction: row;
    justify-content: space-between;
  }
`;

const ImageSection = styled.div<{ $imgUrl: ThemeResponse['img'] }>`
  display: flex;
  border-radius: 0.5625rem;
  width: 100%;
  height: 15.65625rem;
  align-self: stretch;
  background-image: url(${props => props.$imgUrl});
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  position: relative;

  img {
    display: none;
  }

  @media (max-width: 1024px) {
    height: 11.7421875rem;
  }
  @media (max-width: 768px) {
    border-radius: 0.375rem;
    width: 8.75rem;
    height: 8.75rem;
    display: flex;
    flex-direction: column;
  }
`;

const LocationTag = styled.div`
  padding: 0 0.75rem;
  box-sizing: border-box;
  margin: 0.5rem 0 0 0.5rem;
  width: fit-content;
  height: 1.375rem;
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 0.9375rem;
  background: var(--RIU_Primary-400, #515DBA);
  color: var(--RIU_Monochrome-10, #F9F9FB);
  font-family: 'Pretendard-Bold';
  font-size: 0.65625rem;

  @media (max-width: 1024px) {
    padding: 0 0.6328125rem;
    margin: 0.375rem 0 0 0.375rem;
    height: 1.078125rem;
    font-size: 0.5625rem;
  }
  @media (max-width: 768px) {
    height: 1.125rem;
    font-size: 0.625rem;
  }
`;

const AwardsTag = styled.div`
  border: 1px solid var(--RIU_Monochrome-80, #A1A4B5);
  border-radius: 0.9375rem;
  padding: 0 0.75rem;
  box-sizing: border-box;
  margin: 0.5rem 0 0 0.5rem;
  width: fit-content;
  height: 1.375rem;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.25rem;
  background: var(--RIU_Monochrome-10, #F9F9FB);
  color: var(--RIU_Primary-80, #8DA3FF);
  font-family: 'Pretendard-Bold';
  font-size: 0.65625rem;

  @media (max-width: 1024px) {
    padding: 0 0.6328125rem;
    margin: 0.375rem 0 0 0.375rem;
    height: 1.078125rem;
    font-size: 0.5625rem;
  }
  @media (max-width: 768px) {
    height: 1.125rem;
    font-size: 0.625rem;
  }
`;

const StyledAwards = styled(AwardsIcon)`
  width: 0.625rem;
`;

const ItemWrapper = styled.div`
  width: 100%;
  height: 10.59375rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;

  @media (max-width: 1024px) {
    height: 7.9453125rem;
  }
  @media (max-width: 768px) {
    width: 10.4375rem;
    height: 8.75rem;
  }
`;

const TagAndTitleWrapper = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
`;

const TagSection = styled.div`
  margin-top: 0.46875rem;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.375rem;

  @media (max-width: 768px) {
    margin-top: 0.3515625rem;
    gap: 0.28125rem;
  }
  @media (max-width: 768px) {
    margin-top: 0;
    gap: 0.25rem;
  }
`;

const ScoreTag = styled.div`
  border-radius: 0.1875rem;
  padding: 0 0.46875rem;
  height: 1.375rem;
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--RIU_Primary-100, #718FF2);
  color: var(--RIU_Monochrome-10, #F9F9FB);
  font-family: 'Pretendard-Bold';
  font-size: 0.65625rem;

  @media (max-width: 1024px) {
    padding: 0 0.3515625rem;
    height: 1.078125rem;
    font-size: 0.5625rem;
  }
  @media (max-width: 768px) {
    height: 1rem;
    font-size: 0.5rem;
    padding: 0 0.3rem;
  }
`;

const Tag = styled.div`
  border-radius: 0.1875rem;
  padding: 0 0.46875rem;
  height: 1.375rem;
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--RIU_Monochrome-20, #F0F0F4);
  color: var(--RIU_Monochrome-80, #A1A4B5);
  font-family: 'Pretendard-Medium';
  font-size: 0.65625rem;
  white-space: nowrap;
  transition: background 0.2s ease-in-out;

  ${ContentWrapper}:hover & {
    background: var(--RIU_Primary-20, #D0D8FF);
    color: var(--RIU_Primary-200, #6680DF);
  }

  @media (max-width: 1024px) {
    padding: 0 0.3515625rem;
    height: 1.078125rem;
    font-size: 0.5625rem;
  }
  @media (max-width: 768px) {
    height: 1rem;
    font-size: 0.5rem;
  }
`;

const TitleSection = styled.div`
  margin-top: 0.9375rem;
  width: 100%;
  display: flex;
  justify-content: space-between;

  @media (max-width: 1024px) {
    margin-top: 0.703125rem;
  }
  @media (max-width: 768px) {
    margin-top: 0.5rem;
  }
`;

const TitleWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.3125rem;

  @media (max-width: 1024px) {
    gap: 0.234375rem;
  }
  @media (max-width: 768px) {
    gap: 0;
  }
`;

const CafeName = styled.div`
  width: 11.5rem;
  color: var(--RIU_Primary-80, #8DA3FF);
  font-family: 'Pretendard-Bold';
  font-size: 0.65625rem;

  // 말줄임 표시
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  word-break: break-all;

  @media (max-width: 1024px) {
    width: 15.75rem;
    font-size: 0.5625rem;
  }
  @media (max-width: 768px) {
    width: 8.5rem;
    font-size: 0.625rem;
  }
`;

const Title = styled.div`
  width: 11.5rem;
  color: var(--RIU_Primary-600, #303281);
  font-family: 'Pretendard-ExtraBold';
  font-size: 1.3125rem;

  // 말줄임 표시
  text-overflow: ellipsis;
  overflow: hidden;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow-wrap: break-word;

  @media (max-width: 1024px) {
    width: 15.75rem;
    font-size: 1.125rem;
  }
  @media (max-width: 768px) {
    width: 8.5rem;
    font-size: 1rem;
  }
`;

const HeartWrapper = styled.div`
  width: 1.5rem;
  height: 1.5rem;
  position: relative;

  svg {
    position: absolute;
    transition: opacity 0.2s ease-in-out;
  }

  .default {
    opacity: 1;
  }

  .hover {
    opacity: 0;
  }

  // 터치 기기는 누른 뒤에도 hover가 남아 찜을 해제해도 채워진 하트로 보임 (#501)
  @media (hover: hover) {
    &:hover .default {
      opacity: 0;
    }

    &:hover .hover {
      opacity: 1;
    }
  }

  @media (max-width: 1024px) {
    width: 1.125rem;
    height: 1.125rem;
    right: 0.5rem;
  }
  @media (max-width: 768px) {
    width: 1rem;
    height: 1rem;
    bottom: 0.4rem;
  }
`;

const StyledHeartIcon = styled(HeartIcon)`
  width: 100%;
  height: 100%;
  @media (max-width: 768px) {
    width: 120%;
    height: 120%;
  }
`;
const StyledHeartIcon2 = styled(HeartIcon2)`
  width: 100%;
  height: 100%;
  @media (max-width: 768px) {
    width: 120%;
    height: 120%;
  }
`;
const StyledHeartIcon3 = styled(HeartIcon3)`
  width: 100%;
  height: 100%;
  @media (max-width: 768px) {
    width: 120%;
    height: 120%;
  }
`;

const GenreSection = styled.div`
  margin-top: 0.3125rem;
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.1875rem;

  @media (max-width: 1024px) {
    gap: 0.375rem;
  }
  @media (max-width: 768px) {
    gap: 0.5rem;
  }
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
  align-items: center;
  gap: 0.234375rem;
  color: var(--RIU_Monochrome-80, #A1A4B5);
  font-family: 'Pretendard-SemiBold';
  font-size: 0.84375rem;
  ${ItemWrapper}:hover & {
    color: var(--RIU_Primary-80, #8DA3FF);
  }

  @media (max-width: 1024px) {
    gap: 0.17578125rem;
    font-size: 0.6328125rem;
  }
  @media (max-width: 768px) {
    font-size: 0.75rem;
  }
`;

const CautionWrapper = styled.div<{ type: 'priceCaution' | 'headCountCaution' }>`
  border-radius: 1.875rem;
  padding: ${(props) => (props.type === 'headCountCaution') ? '0.25rem 0.625rem' : '0'};
  width: ${(props) => (props.type === 'headCountCaution') ? '100%' : 'auto'};
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background-color: ${(props) => (props.type === 'headCountCaution') ? 'var(--RIU_Primary-500, #4648A7)' : 'transparent'};
  color: ${(props) => (props.type === 'headCountCaution') ? 'var(--RIU_Monochrome-10, #F9F9FB)' : 'var(--RIU_Monochrome-60, #C4C6D1)'};
  font-family: 'Pretendard-SemiBold';
  font-size: 0.84375rem;
  line-height: normal;

  @media (max-width: 1024px) {
    gap: 0.17578125rem;
    font-size: 0.6328125rem;
  }
  @media (max-width: 768px) {
    padding: ${(props) => (props.type === 'headCountCaution') ? '0.125rem 0.5rem' : '0'};
    width: ${(props) => (props.type === 'headCountCaution') ? '70%' : 'auto'};
    font-size: 0.75rem;
  }
`;

const StyledCautionIcon = styled(CautionIcon)`
  width: 0.75rem;
  height: 0.75rem;
`;

const Price = styled.div`
  flex-shrink: 0;
  white-space: nowrap;
  color: var(--RIU_Primary-80, #8DA3FF);
  font-family: 'Pretendard-ExtraBold';
  font-size: 0.84375rem;

  @media (max-width: 1024px) {
    font-size: 0.6328125rem;
  }
  @media (max-width: 768px) {
    font-size: 0.75rem;
  }
`;

const PerPersonPrice = styled.div`
  min-width: 0;
  font-size: 0.75rem;

  // 말줄임 표시
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;

  @media (max-width: 1024px) {
    font-size: 0.5625rem;
  }
  @media (max-width: 768px) {
    font-size: 0.6875rem;
  }
`;
