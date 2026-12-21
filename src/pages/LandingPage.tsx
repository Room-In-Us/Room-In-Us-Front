import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import LogoIcon from '../shared/assets/icons/common/logo.svg?react';
import TextLogo from '../shared/assets/icons/landing/landingTextLogo1.svg?react';
import NoiseFilter from '../shared/assets/icons/login/loginNoiseFilter.svg';
import LandingSection1 from '../features/landing/LandingSection1';
import LandingSection2 from '../features/landing/LandingSection2';
import LandingSection3 from '../features/landing/LandingSection3';
import { pressable } from '../shared/utils/pressable';

function LandingPage() {
  const [darkOpacity, setDarkOpacity] = useState(0);
  const [heroScale, setHeroScale] = useState(1);

  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => {
      const max = 300;
      const y = window.scrollY;
      const t = Math.min(1, Math.max(0, y / max)); // 0~1

      setDarkOpacity(t * 0.3); // 어두워지는 정도

      const minScale = 0.8; // 히어로 영역 축소 비율
      setHeroScale(1 - (1 - minScale) * t);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <Root>
      {/* 히어로 영역 */}
      <HeroFixed $darkOpacity={darkOpacity}>
        <HeroContentLayer $scale={heroScale}>
          <LogoWrapper>
            <StyledLogoIcon />
          </LogoWrapper>

          <DescriptionWrapper>
            <Text>방탈출,</Text>
            <Text>추천부터 일정관리까지</Text>
            <TextRowWrapper>
              <StyledTextLogo />
              <Text>로 한 번에!</Text>
            </TextRowWrapper>
          </DescriptionWrapper>

          <Button {...pressable} onClick={() => navigate('/')}>
            <ButtonText>바로 시작하기</ButtonText>
          </Button>
        </HeroContentLayer>
      </HeroFixed>

      {/* 스크롤로 올라오는 콘텐츠 */}
      <ScrollLayer>
        <LandingSection1 />
        <LandingSection2 />
        <LandingSection3 />
      </ScrollLayer>
    </Root>
  );
}

export default LandingPage;

// CSS
const Root = styled.div`
  width: 100%;
`;

const HeroFixed = styled.div<{ $darkOpacity: number }>`
  font-size: 0.75rem;
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100vh;

  position: fixed;
  overflow: hidden;

  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 2.5em;

  z-index: 0;

  background-color: hsla(231, 100%, 89%, 1);
  background-image: radial-gradient(at 0% 49%, hsla(212, 19%, 78%, 1) 0px, transparent 50%),
    radial-gradient(at 0% 100%, hsla(216, 38%, 77%, 1) 0px, transparent 50%),
    radial-gradient(at 51% 100%, hsla(228, 28%, 65%, 1) 0px, transparent 50%),
    radial-gradient(at 100% 100%, hsla(232, 33%, 55%, 1) 0px, transparent 50%),
    radial-gradient(at 100% 44%, hsla(239, 57%, 59%, 1) 0px, transparent 50%),
    radial-gradient(at 100% 0%, hsla(235, 68%, 66%, 1) 0px, transparent 50%),
    radial-gradient(at 52% 0%, hsla(228, 60%, 81%, 1) 0px, transparent 50%);

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: #000;
    opacity: ${({ $darkOpacity }) => $darkOpacity ?? 0};
    transition: opacity 80ms linear;
    pointer-events: none;
    z-index: 3;
  }

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background-image: url(${NoiseFilter});
    background-repeat: repeat;
    background-size: cover;
    opacity: 0.5;
    pointer-events: none;
    z-index: 1;
  }

  @media (max-width: 768px), (max-height: 560px) {
    gap: 1.875em;
  }
`;

const HeroContentLayer = styled.div<{ $scale: number }>`
  position: relative;
  z-index: 2;

  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 2.5em;

  transform: scale(${({ $scale }) => $scale ?? 1});
  transform-origin: center;

  transition: transform 80ms linear;

  @media (max-width: 768px), (max-height: 560px) {
    gap: 1.875em;
  }

  /* 세로가 낮으면 헤더 아래~섹션1(90vh) 위 사이 가운데에 둠 */
  @media (max-height: 560px) {
    box-sizing: border-box;
    padding: 5.625rem 0 10vh;
  }
`;

const ScrollLayer = styled.div`
  font-size: 0.75rem;
  padding-top: 90vh;
  position: relative;
  z-index: 1;
  pointer-events: none;
`;

const LogoWrapper = styled.div`
  border-radius: 1.25em;
  width: 7.5em;
  height: 7.5em;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--RIU_Monochrome-10, #f9f9fb);
  z-index: 1;

  @media (max-width: 768px), (max-height: 560px) {
    border-radius: 0.625em;
    width: 3.75em;
    height: 3.75em;
  }
`;

const StyledLogoIcon = styled(LogoIcon)`
  width: 5em;

  @media (max-width: 768px), (max-height: 560px) {
    width: 2.5em;
  }
`;

const DescriptionWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.25em;
  z-index: 1;

  @media (max-width: 768px), (max-height: 560px) {
    gap: 0.625em;
  }
`;

const Text = styled.div`
  color: var(--RIU_Monochrome-10, #f9f9fb);
  font-family: 'Pretendard-Bold';
  font-size: 3em;
  line-height: normal;

  @media (max-width: 768px), (max-height: 560px) {
    font-size: 1.75em;
  }
`;

const TextRowWrapper = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 1.25em;

  @media (max-width: 768px), (max-height: 560px) {
    gap: 0.625em;
  }
`;

const StyledTextLogo = styled(TextLogo)`
  width: 13.75em;
  height: 4.875em;

  @media (max-width: 768px), (max-height: 560px) {
    height: 2.25em;
    width: 6.1875em;
  }
`;

const Button = styled.div`
  border-radius: 2.5em;
  display: flex;
  width: 18.75em;
  height: 3.5em;
  justify-content: center;
  align-items: center;
  flex-shrink: 0;
  background: var(--RIU_Primary-Gradient-02, linear-gradient(282deg, #5b6acc 0%, #718ff2 100%));
  cursor: pointer;
  z-index: 1;

  @media (max-width: 768px), (max-height: 560px) {
    width: 15em;
    height: 2.5em;
  }
`;

const ButtonText = styled.div`
  color: var(--RIU_Monochrome-10, #f9f9fb);
  font-family: 'Pretendard-Bold';
  font-size: 1.125em;
  line-height: 1.4625em;

  @media (max-width: 768px), (max-height: 560px) {
    font-size: 0.875em;
  }
`;
