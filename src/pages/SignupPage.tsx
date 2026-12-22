import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useRecoilState } from 'recoil';
import { signupSectionState } from '../features/auth/model/authAtom';
import useAuthSession from '../shared/hooks/useAuthSession';
import NoiseFilter from '../shared/assets/icons/login/loginNoiseFilter.svg';
import TextLogo from '../shared/assets/icons/common/textLogo.svg?react'
import NicknameSection from '../features/auth/ui/NicknameSection';
import AgreeSection from '../features/auth/ui/AgreeSection';
import CompleteSection from '../features/auth/ui/CompleteSection';

function SignupPage() {
  const [signupSection, setSignupSection] = useRecoilState(signupSectionState);
  const navigate = useNavigate();
  const isLoggedIn = useAuthSession();

  // 이미 가입한 회원이 /signup에 오면 홈으로 (#440)
  // 첫 단계에서만 본다. 새 회원은 약관 단계에서 가입하며 로그인되고 바로 완료 화면으로 넘어가야 함
  useEffect(() => {
    if (isLoggedIn && signupSection === 'nickname') navigate('/', { replace: true });
    // 소셜 로그인 없이(가입 코드 없이) 주소로 들어오면 로그인 화면으로 (#462)
    else if (isLoggedIn === false && signupSection === 'nickname' && !localStorage.getItem('userCode')) navigate('/login', { replace: true });
  }, [isLoggedIn, signupSection, navigate]);

  // 완료 화면을 보고 떠나면 첫 단계로 되돌린다. 다시 오면 위 규칙으로 홈 이동 (#447)
  useEffect(() => () => {
    if (signupSection === 'complete') setSignupSection('nickname');
  }, [signupSection, setSignupSection]);

  return (
    <PageWrapper>
      <StyledTextLogo/>

      {/* 닉네임 섹션 */}
      {(signupSection === "nickname") && <NicknameSection />}

      {/* 약관동의 섹션 */}
      {(signupSection === "agree") && <AgreeSection />}

      {/* 가입완료 섹션 */}
      {(signupSection === "complete") && <CompleteSection />}

    </PageWrapper>
  );
}

export default SignupPage;

const PageWrapper = styled.div`
font-size: 0.75rem;
  width: 100%; // 100vw는 세로 스크롤바 폭만큼 넘쳐 가로 스크롤이 생김 (#491)
  min-height: calc(100vh - 2.375rem - 1px); // 가로 모드처럼 화면보다 카드가 길면 늘어나 위가 잘리지 않게 (#491)
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6.25em;
  position: relative;
  z-index: 0;
  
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

  @media (max-width: 768px) {
    min-height: 100vh;
  }
`;

const StyledTextLogo = styled(TextLogo)`
  width: 35em;
  height: 15.125em;
  z-index: 1;

  @media (max-width: 768px) {
    display: none;
  }
`;
