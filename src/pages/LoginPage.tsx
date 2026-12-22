import { navigateAfterAnalytics, track } from '../shared/utils/analytics';
import { pressable } from '../shared/utils/pressable';
import axios from 'axios';
import styled from 'styled-components';
import NoiseFilter from '../shared/assets/icons/login/loginNoiseFilter.svg';
import TextLogo from '../shared/assets/icons/common/textLogo.svg?react';
import LoginIllust from '../shared/assets/images/login/loginIllust.png';
import KakaoLogo from '../shared/assets/icons/login/kakaoLogo.svg?react';
import GoogleLogo from '../shared/assets/icons/login/googleLogo.svg?react';
import useDevice from '../shared/hooks/useDevice';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import useAuthSession from '../shared/hooks/useAuthSession';
import { completeAuthSessionCheck, getAuthSessionGeneration, isAuthSessionCurrent } from '../shared/auth/sessionState';
import { clearAuthSession } from '../shared/auth/authSession';
import { getMemberInfoAPI } from '../features/auth/api/memberAPI';

type SocialProviderProps = { type: 'kakao' | 'google' };

function LoginPage() {
  // 반응형 함수
  const { isMobile } = useDevice();

  // 네비게이션
  const navigate = useNavigate();
  const isLoggedIn = useAuthSession();

  // 로그인한 채로 /login에 오면 로그아웃 없이 다시 로그인하지 않게 홈으로 (#433)
  useEffect(() => {
    if (isLoggedIn) navigate('/', { replace: true });
  }, [isLoggedIn, navigate]);

  // /login에서는 공통 세션 확인을 건너뛰므로 토큰이 있을 때만 직접 확인. 만료면 재발급 없이 실패해 로그인 화면 유지
  // 만료(401)면 남은 토큰을 정리. 네트워크 오류 등은 토큰을 그대로 둔다 (#460)
  useEffect(() => {
    if (!localStorage.getItem('accessToken')) return;
    const generation = getAuthSessionGeneration();
    getMemberInfoAPI()
      .then(() => completeAuthSessionCheck(generation, true))
      .catch((error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 401 && isAuthSessionCurrent(generation)) clearAuthSession();
      });
  }, []);

  // 카카오 로그인
  const handleKakaoLogin = () => {
    track('login_start');
    navigateAfterAnalytics(() => { window.location.href = `${import.meta.env.VITE_SERVER_URL_API}oauth2/authorization/kakao`; });
  };

  // 구글 로그인
  const handleGoogleLogin = () => {
    track('login_start');
    navigateAfterAnalytics(() => { window.location.href = `${import.meta.env.VITE_SERVER_URL_API}oauth2/authorization/google`; });
  };

  return (
    <PageWrapper>
      {!isMobile && <StyledTextLogo />}
      <ContentWrapper>
        {/* 로고 영역 */}
        {isMobile && <StyledTextLogo />}
        <StyledIllust src={LoginIllust} />
        <DescriptionWrapper>
          방탈출 후기와 예약을 한 눈에 살필 수 있는
          <BoldText>루미너스</BoldText>
        </DescriptionWrapper>

        <ButtonSection>
          {/* 카카오 로그인 */}
          <SocialLoginButton {...pressable} type="kakao" onClick={handleKakaoLogin}>
            <StyledKakaoLogo />
            <LoginText type="kakao">카카오 계정으로 로그인</LoginText>
          </SocialLoginButton>

          {/* 구글 로그인 */}
          <SocialLoginButton {...pressable} type="google" onClick={handleGoogleLogin}>
            <StyledGoogleLogo />
            <LoginText type="google">구글 계정으로 로그인</LoginText>
          </SocialLoginButton>
          <GuestAccessButton {...pressable} onClick={() => navigate('/')}>로그인 없이 둘러보기</GuestAccessButton>
        </ButtonSection>
      </ContentWrapper>
    </PageWrapper>
  );
}

export default LoginPage;

const PageWrapper = styled.div`
  font-size: 0.75rem;
  width: 100%; // 100vw는 세로 스크롤바 폭만큼 넘쳐 가로 스크롤이 생김 (#491)
  min-height: calc(100vh - 2.375rem - 1px); // 100vh-풋터. 가로 모드처럼 화면보다 카드가 길면 늘어나 위가 잘리지 않게 (#491)
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6.25em;
  position: relative;
  z-index: 0;

  background-color: hsla(231, 100%, 89%, 1);
  background-image: radial-gradient(at 0% 49%, hsla(212, 19%, 78%, 1) 0px, transparent 50%),
    radial-gradient(at 0% 100%, hsla(216, 38%, 77%, 1) 0px, transparent 50%),
    radial-gradient(at 51% 100%, hsla(228, 28%, 65%, 1) 0px, transparent 50%),
    radial-gradient(at 100% 100%, hsla(232, 33%, 55%, 1) 0px, transparent 50%),
    radial-gradient(at 100% 44%, hsla(239, 57%, 59%, 1) 0px, transparent 50%),
    radial-gradient(at 100% 0%, hsla(235, 68%, 66%, 1) 0px, transparent 50%),
    radial-gradient(at 52% 0%, hsla(228, 60%, 81%, 1) 0px, transparent 50%),
    radial-gradient(at 0% 0%, hsla(213, 20%, 80%, 1) 0px, transparent 50%);

  &::after {
    content: '';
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

  @media (max-width: 768px) {
    min-height: 100vh;
  }
`;

const StyledTextLogo = styled(TextLogo)`
  width: 35em;
  height: 15.1em;
  z-index: 1;

  @media (max-width: 768px) {
    width: 100%; // 폭 35em(420px)이 남으면 모바일 화면이 옆으로 넘침. 그림은 높이에 맞춰 그대로 (#437)
    height: 5.67188em;
    fill: #718ff2;
    line {
      stroke: #718ff2;
    }
  }
`;

const ContentWrapper = styled.div`
  border-radius: 1.875em;
  padding: 1.875em 2.5em;
  box-sizing: border-box;
  width: 32.5em;
  height: 48.75em;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 2.5em;
  background-color: #fff;
  z-index: 1;

  @media (max-width: 768px) {
    border-radius: 0.9375em;
    width: 20.9375em;
    height: 40.625em;
    padding: 0em 1.875em;
    gap: 1.25em;
  }
`;

const StyledIllust = styled.img`
  width: 18.75em;
  height: 18.75em;
  flex-shrink: 0;

  @media (max-width: 768px) {
    width: 12.5em;
    height: 12.5em;
    aspect-ratio: 1/1;
  }
`;

const DescriptionWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.625em;
  color: var(--RIU_Monochrome-500, #515467);
  font-family: 'Pretendard-Regular';
  font-size: 0.875em;
  line-height: normal;

  @media (max-width: 768px) {
    gap: 0.375em;
    font-size: 0.625em;
  }
`;

const BoldText = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  font-family: 'Pretendard-Bold';
  font-size: 1.42857em;
  line-height: normal;

  @media (max-width: 768px) {
    font-size: 1.6em;
  }
`;

const ButtonSection = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.625em;
`;

const LoginText = styled.div<SocialProviderProps>`
  color: ${({ type }) => (type == 'kakao' ? '#000' : '#1E1E2B')};
  font-family: 'Pretendard-Bold';
  line-height: 130%;
  z-index: 1;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const SocialLoginButton = styled.div<SocialProviderProps>`
  border: ${({ type }) => (type == 'kakao' ? 'none' : '1px solid #B7C1D4')};
  display: flex;
  width: 100%;
  height: 3.125em;
  justify-content: center;
  align-items: center;
  gap: 0.625em;
  align-self: stretch;
  border-radius: 2.5em;
  background: ${({ type }) => (type == 'kakao' ? '#FEE500' : '#FFF')};
  cursor: pointer;
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(19, 26, 115, 0.5);
    opacity: 0;
    transition: all 0.1s ease-in-out;
  }

  &:hover::before {
    opacity: 0.2;
  }

  @media (max-width: 768px) {
    height: 2.25em;
    gap: 0.46875em;
  }
`;

const StyledKakaoLogo = styled(KakaoLogo)`
  width: 1.5625em;
  height: 1.458125em;
  z-index: 1;

  @media (max-width: 768px) {
    width: 1.17188em;
    height: 1.09375em;
    flex-shrink: 0;
  }
`;

const StyledGoogleLogo = styled(GoogleLogo)`
  width: 1.5625em;
  height: 1.5625em;
  z-index: 1;

  @media (max-width: 768px) {
    width: 1.17188em;
    height: 1.17188em;
    flex-shrink: 0;
  }
`;

const GuestAccessButton = styled.div`
  margin-top: 0.625em;
  color: var(--RIU_Primary-100, #718ff2);
  font-family: 'Pretendard-Bold';
  font-size: 0.875em;
  line-height: normal;
  text-decoration-line: underline;
  text-decoration-style: solid;
  text-decoration-skip-ink: auto;
  text-decoration-thickness: auto;
  text-underline-offset: auto;
  text-underline-position: from-font;
  cursor: pointer;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;
