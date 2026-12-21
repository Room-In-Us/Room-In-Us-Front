import { track } from '../../../shared/utils/analytics';
import styled from "styled-components";
import TextLogo from '../../../shared/assets/icons/main/mainTextLogo.svg?react';
import SearchInput from "../../../shared/components/SearchInput";
import LocationIcon from '../../../shared/assets/icons/main/locationIcon.svg?react';
import LevelIcon from '../../../shared/assets/icons/main/levelIcon.svg?react';
import GenreIcon from '../../../shared/assets/icons/main/genreIcon.svg?react';
import { useNavigate } from "react-router-dom";
import NoiseFilter from '../../../shared/assets/icons/main/noiseFilter.svg';
import { useState } from "react";
import { pressable } from '../../../shared/utils/pressable';

function HeroSection() {
  const navigate = useNavigate();

  const [keyword, setKeyword] = useState('');

  const goToSearchPage = () => {
    const trimmed = keyword.trim();
    if (!trimmed) return;
    navigate('/search', { state: { keyword: trimmed } });
  };

  return (
    <HeroWrapper aria-labelledby="home-hero-title">
      <HeroTextBlock>
        <HeroTitle id="home-hero-title">방탈출 테마와 후기를 한곳에서 찾는 Room-In-Us</HeroTitle>
        <HeroDescription>
          지역, 장르, 숙련도별로 방탈출 테마를 탐색하고 실제 이용 후기와 예약 정보를 확인해보세요.
        </HeroDescription>
      </HeroTextBlock>

      {/* 로고 영역 */}
      <StyledTextLogo aria-hidden="true" focusable="false" />

      <SearchWrapper>
        {/* 검색창 */}
        <InputWrapper>
          <SearchInput
            type='main'
            keyword={keyword}
            setKeyword={setKeyword}
            onSearch={goToSearchPage}
          />
        </InputWrapper>

        <ButtonWrapper>
          {/* 지역 버튼 */}
          <StyledButton {...pressable} onClick={() => { track('select_search_entry', { entry_type: 'region' }); navigate('/location'); }}>
            <ButtonTop>
              <StyledLocationIcon/>
            </ButtonTop>
            <ButtonBottom>
              지역별로<br />모아보기
            </ButtonBottom>
          </StyledButton>

          {/* 숙련도 버튼 */}
          <StyledButton {...pressable} onClick={() => { track('select_search_entry', { entry_type: 'level' }); navigate('/level'); }}>
            <ButtonTop>
              <StyledLevelIcon/>
            </ButtonTop>
            <ButtonBottom>
              숙련도별로<br />모아보기
            </ButtonBottom>
          </StyledButton>

          {/* 장르 버튼 */}
          <StyledButton {...pressable} onClick={() => { track('select_search_entry', { entry_type: 'genre' }); navigate('/genre'); }}>
            <ButtonTop>
              <StyledGenreIcon/>
            </ButtonTop>
            <ButtonBottom>
              장르별로<br />모아보기
            </ButtonBottom>
          </StyledButton>
        </ButtonWrapper>
      </SearchWrapper>
    </HeroWrapper>
  )
}

export default HeroSection;

// CSS
const HeroWrapper = styled.section`
  width: 100%; // 100vw는 세로 스크롤바 폭만큼 넘쳐 가로 스크롤이 생김 (#491)
  height: 31.25rem;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-shrink: 0;
  gap: 5.625rem;
  overflow: hidden;
  z-index: 5;
  position: relative;
  
  background-color:hsla(231,100%,89%,1);
  background-image:
    radial-gradient(at 0% 49%, hsla(212,19%,78%,1) 0px, transparent 50%),
    radial-gradient(at 0% 100%, hsla(216,38%,77%,1) 0px, transparent 50%),
    radial-gradient(at 51% 100%, hsla(228,28%,65%,1) 0px, transparent 50%),
    radial-gradient(at 100% 100%, hsla(232,33%,55%,1) 0px, transparent 50%),
    radial-gradient(at 100% 44%, hsla(239,57%,59%,1) 0px, transparent 50%),
    radial-gradient(at 100% 0%, hsla(235,68%,66%,1) 0px, transparent 50%),
    radial-gradient(at 52% 0%, hsla(228,60%,81%,1) 0px, transparent 50%),
    radial-gradient(at 0% 0%, hsla(213,20%,80%,1) 0px, transparent 50%);

  &::after {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-image: url(${NoiseFilter});
    background-repeat: repeat;
    background-size: cover;
    opacity: 0.5;
    pointer-events: none;
  }

  @media (max-width: 1024px) {
    height: 36.5625rem;
    flex-direction: column;
    gap: 2.34375rem;
  }
  @media (max-width: 768px) {
    padding-bottom: 2.5rem;
    box-sizing: border-box;
    height: 23.4375rem;
    justify-content: end;
    gap: 1.875rem;
  }
`;

const HeroTextBlock = styled.div`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

const HeroTitle = styled.h1`
  margin: 0;
`;

const HeroDescription = styled.p`
  margin: 0;
`;

const StyledTextLogo = styled(TextLogo)`
  width: 26.25rem;
  flex-shrink: 0;
  z-index: 100;

  @media (max-width: 1024px) {
    width: 20.8125rem;
  }
  @media (max-width: 768px) {
    width: 17.5rem;
    max-width: calc(100% - 7.5rem); /* 414px 미만에서 헤더 로고(오른쪽 끝 60px)와 겹치지 않게 (#523) */
    height: 7.5625rem;
  }
`;

const SearchWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.875rem;
  z-index: 100;

  @media (max-width: 1024px) {
    gap: 1.40625rem;
  }
  @media (max-width: 768px) {
    gap: 0.9375rem;
  }
`;

const InputWrapper = styled.div`
  width: 21.875rem;
  display: flex;
  justify-content: center;

  @media (max-width: 768px) {
    width: 16.40625rem;
  }
  @media (max-width: 768px) {
    div {
      width: 16.40625rem;
      height: 1.96875rem;
    }
    svg {
      width: 0.9375rem;
    }
  }
`;

const ButtonWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 1.875rem;

  @media (max-width: 1024px) {
    gap: 1.40625rem;
  }
  @media (max-width: 768px) {
    font-size: 0.5rem;
  }
`;

const ButtonTop = styled.div`
  border-radius: 0.46875rem 0.46875rem 0 0;
  width: 100%;
  height: 4.375rem;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #F9F9FB;
  transition: background 0.3s ease-in-out;

  @media (max-width: 1024px) {
    height: 3.28125rem;
  }
`;

const StyledButton = styled.div`
  width: 7.5rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  
  &:hover ${ButtonTop} {
    background: var(--RIU_Primary-Gradient-02, linear-gradient(282deg, #5B6ACC 0%, #718FF2 100%));
    transition: background 0.3s ease-in-out;
  }
  &:hover svg {
    fill: #F9F9FB;
  }

  @media (max-width: 1024px) {
    width: 5.625rem;
  }
`;

const ButtonBottom = styled.div`
  border-radius: 0 0 0.46875rem 0.46875rem;
  width: 100%;
  height: 3.125rem;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #1B1C5C;
  color: #F9F9FB;
  text-align: center;
  font-family: 'Pretendard-Medium';
  font-size: 0.875rem;
  line-height: 130%;

  @media (max-width: 1024px) {
    height: 2.34375rem;
    font-size: 0.65625rem;
  }
`;

const StyledLocationIcon = styled(LocationIcon)`
  width: 2.34375rem;
  @media (max-width: 1024px) {
    width: 1.7578125rem;
  }
`;
const StyledLevelIcon = styled(LevelIcon)`
  width: 2.34375rem;
  @media (max-width: 1024px) {
    width: 1.7578125rem;
  }
`;
const StyledGenreIcon = styled(GenreIcon)`
  width: 2.34375rem;
  @media (max-width: 1024px) {
    width: 1.7578125rem;
  }
`;
