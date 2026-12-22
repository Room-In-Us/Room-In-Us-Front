import { useLayoutEffect, useRef, useState } from "react";
import styled from "styled-components";
import { useRecoilState } from 'recoil';
import { useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { signupSectionState, nicknameBackupState } from "../model/authAtom";
import { postSignupAPI } from "../api/authAPI";
import { checkAuthSession } from "../../../shared/auth/authSession";
import { getAuthSessionGeneration, hasAuthSessionExpired, isAuthSessionCurrent, synchronizeAuthSessionToken } from '../../../shared/auth/sessionState';
import type { SignUpRequest } from '../api/types';
import { pressable } from '../../../shared/utils/pressable';

type SignupAttempt = { status: 'pending' | 'succeeded' };
type SignupOperation = { code: string; generation: number; authGeneration: number };
// 서버에 전달된 가입은 언마운트로 취소되지 않는다. 재진입해도 같은 코드의
// 진행 중 요청과 확인된 성공은 다시 전송하지 않으며, 새로고침 시에는 초기화된다.
const signupAttempts = new Map<string, SignupAttempt>();

function AgreeSection() {
  // state 관리
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [agreeMarketing, setAgreeMarketing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [, setSignupSection] = useRecoilState(signupSectionState);
  const [nicknameBackup, setNicknameBackup] = useRecoilState(nicknameBackupState);
  const navigate = useNavigate();
  const mountedSignup = useRef(false);
  const signupGeneration = useRef(0);
  const pendingSignup = useRef<SignupOperation | null>(null);
  const activeSignupCode = useRef<string | null>(localStorage.getItem('userCode'));

  useLayoutEffect(() => {
    mountedSignup.current = true;
    return () => {
      mountedSignup.current = false;
      signupGeneration.current += 1;
      pendingSignup.current = null;
    };
  }, []);

  // 동의하기 핸들러
  const handleAgree = (option: 'terms' | 'privacy' | 'marketing' | 'all') => {
    if (option === "terms") {
      setAgreeTerms(!agreeTerms);
    } else if (option === "privacy") {
      setAgreePrivacy(!agreePrivacy);
    } else if (option === "marketing") {
      setAgreeMarketing(!agreeMarketing);
    } else {
      if (agreeTerms === false || agreePrivacy === false || agreeMarketing === false) {
        setAgreeTerms(true);
        setAgreePrivacy(true);
        setAgreeMarketing(true);
      } else {
        setAgreeTerms(false);
        setAgreePrivacy(false);
        setAgreeMarketing(false);
      }
    }
  }
  
  // 회원 가입
  const onSubmit = async () => {
    if (!mountedSignup.current) return;
    const code = localStorage.getItem('userCode');
    if (activeSignupCode.current !== code) {
      activeSignupCode.current = code;
      signupGeneration.current += 1;
      pendingSignup.current = null;
    }
    if (code === null) {
      alert('회원가입 중 문제가 발생했습니다. 다시 시도해 주세요.');
      return;
    }
    if (pendingSignup.current?.code === code || signupAttempts.has(code)) return;
    const operation: SignupOperation = { code, generation: ++signupGeneration.current, authGeneration: getAuthSessionGeneration() };
    const attempt: SignupAttempt = { status: 'pending' };
    signupAttempts.set(code, attempt);
    pendingSignup.current = operation;
    setIsSubmitting(true);
    const isCurrent = (allowExpired = false) => {
      if (!mountedSignup.current || pendingSignup.current !== operation
        || signupGeneration.current !== operation.generation) return false;
      synchronizeAuthSessionToken();
      const expired = allowExpired && hasAuthSessionExpired(operation.authGeneration);
      const currentCode = localStorage.getItem('userCode');
      // 현재 세션의 재발급 실패는 userCode도 제거한다. 이 경우에만 기존 오류
      // 안내를 유지하며, 다른 코드·세션으로 바뀐 요청의 결과는 적용하지 않는다.
      return (currentCode === code || (expired && currentCode === null))
        && (isAuthSessionCurrent(operation.authGeneration) || expired);
    };
    try {
      // 서버로 보낼 데이터 가공
      const payload: SignUpRequest = {
        code,
        nickname: nicknameBackup,
        isTermAgreed: agreeTerms,
        isPrivacyAgreed: agreePrivacy,
        isMarketingAgreed: agreeMarketing,
      };

      // 회원가입 API 호출
      const signupRequest = postSignupAPI(payload);
      operation.authGeneration = getAuthSessionGeneration();
      const response = await signupRequest;
      attempt.status = 'succeeded';
      if (!isCurrent()) return;
      // 가입 성공과 자동 로그인 성공을 구분한다. 토큰 없는 성공의 후속 UX는
      // 확인되지 않았으므로 현재 화면을 유지하고 실패로 안내하지 않는다.
      if (!response.accessToken) return;
      localStorage.setItem("accessToken", response.accessToken);

      const memberRequest = checkAuthSession({ force: true });
      operation.authGeneration = getAuthSessionGeneration();
      const memberInfo = await memberRequest;
      if (!isCurrent() || !memberInfo) return;

      setSignupSection("complete");
    } catch (error) {
      if (attempt.status === 'pending' && signupAttempts.get(code) === attempt) signupAttempts.delete(code);
      if (!isCurrent(true)) return;
      console.error(attempt.status === 'succeeded' ? '회원가입 후 자동 로그인 실패:' : '회원가입 실패:', error);
      const status = attempt.status === 'pending' && isAxiosError(error) ? error.response?.status : undefined;
      if (status === 409) {
        // 그사이 다른 사람이 닉네임을 가져감(EXIST_NICKNAME). 닉네임 단계로 돌려보냄 (#528)
        alert('이미 존재하는 닉네임입니다. 닉네임을 다시 입력해 주세요.');
        setNicknameBackup('');
        setSignupSection('nickname');
      } else if (status === 404) {
        // 가입 코드로 가입 전 회원을 못 찾음(NOT_FOUND_USER). 다시 로그인부터 (#528)
        alert('가입 정보가 만료되었습니다. 다시 로그인해 주세요.');
        localStorage.removeItem('userCode');
        setSignupSection('nickname');
        navigate('/login', { replace: true });
      } else {
        alert('회원가입 중 문제가 발생했습니다. 다시 시도해 주세요.');
      }
    } finally {
      if (pendingSignup.current === operation) pendingSignup.current = null;
      if (mountedSignup.current && pendingSignup.current === null) setIsSubmitting(false);
    }
  };

  return (
    <SectionWrapper>
      <ContentWrapper>
        <PageNumber>
          2/2
        </PageNumber>
        <TitleWrapper>
          <Title>반가워요!</Title>
          <Description>방탈출 예약을 쉽고 편리하게 도와주는 루미너스입니다 :&#41;</Description>
        </TitleWrapper>
        <AgreeWrapper>
          <SubTitle>약관 동의</SubTitle>
          <ListWrapper>
            <StyledCheckkBox onClick={() => handleAgree("all")} isChecked={agreeTerms && agreePrivacy && agreeMarketing}>✓</StyledCheckkBox>
            <Text style={{ cursor: 'pointer' }} onClick={() => handleAgree("all")}>전체 동의</Text>
          </ListWrapper>
        </AgreeWrapper>
        <ListWrapper>
          <StyledCheckkBox onClick={() => handleAgree("terms")} isChecked={agreeTerms}>✓</StyledCheckkBox>
          <Text {...pressable} style={{ cursor: 'pointer' }} onClick={() => window.open('/terms', '_blank', 'width=600,height=800')}><Option>&#91;필수&#93;</Option> 이용 약관</Text>
        </ListWrapper>
        <ListWrapper>
          <StyledCheckkBox onClick={() => handleAgree("privacy")} isChecked={agreePrivacy}>✓</StyledCheckkBox>
          <Text {...pressable} style={{ cursor: 'pointer' }} onClick={() => window.open('/privacy', '_blank', 'width=600,height=800')}><Option>&#91;필수&#93;</Option> 개인정보 수집 및 이용</Text>
        </ListWrapper>
        <ListWrapper>
          <StyledCheckkBox onClick={() => handleAgree("marketing")} isChecked={agreeMarketing}>✓</StyledCheckkBox>
          <Text style={{ cursor: 'pointer' }} onClick={() => handleAgree("marketing")}><Option>&#91;선택&#93;</Option> 마케팅 수신 동의</Text>
        </ListWrapper>
      </ContentWrapper>

      <SignupButton onClick={onSubmit} disabled={!agreeTerms || !agreePrivacy || isSubmitting}>
        <SignupText disabled={!agreeTerms || !agreePrivacy || isSubmitting}>회원가입 완료</SignupText>
      </SignupButton>
    </SectionWrapper>
  )
}

export default AgreeSection;

// CSS
const SectionWrapper = styled.div`
  border-radius: 1.875em;
  padding: 1.875em 2.5em;
  box-sizing: border-box;
  width: 32.5em;
  height: 50em;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: stretch;
  background-color: #FFF;
  z-index: 1;

  @media (max-width: 768px) {
    border-radius: 0.9375em;
    padding: 1.25em;
    width: 20.9375em;
    height: 40.625em;
  }
`;

const ContentWrapper = styled.div`
  display: flex;
  flex-direction: column;
`;

const PageNumber = styled.div`
  color: var(--RIU_Monochrome-200, #717486);
  font-family: 'Pretendard-Bold';
  line-height: 130%;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const TitleWrapper = styled.div`
  margin: 1.5625em 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.625em;
`;

const Title = styled.div`
  color: var(--RIU_Primary-100, #718FF2);
  font-family: 'Pretendard-Bold';
  font-size: 1.125em;
  line-height: 130%;
`;

const Description = styled.div`
  color: var(--RIU_Monochrome-200, #717486);
  font-family: 'Pretendard-Medium';
  font-size: 0.875em;
  line-height: 130%;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const AgreeWrapper = styled.div`
  border-bottom: 1px solid var(--Grayscale-900, #383846);
  padding-bottom: 0.625em;
  display: flex;
  flex-direction: column;
`;

const SubTitle = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  font-family: 'Pretendard-Bold';
  font-size: 0.875em;
  line-height: 130%;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const ListWrapper = styled.div`
  margin-top: 0.625em;
  height: 1.25em;
  display: flex;
  align-items: center;

  @media (max-width: 768px) {
    height: 0.9375em;
  }
`;

const StyledCheckkBox = styled.button<{ isChecked: boolean }>`
  border: ${(props) => (props.isChecked ? "1.5px solid #718FF2" : "1.5px solid #D4D4D4")};
  border-radius: 3.125em;
  padding: 0;
  margin: 0.125em 0.75em 0.125em 0.125em;
  width: 1.3333em;
  height: 1.3333em;
  display: flex;
  justify-content: center;
  align-items: center;
  line-height: 100%;
  background-color: ${(props) => (props.isChecked ? "var(--RIU_Primary-100, #718FF2)" : "transparent")};
  color: #FFF;
  font-size: 0.75em;
  font-family: 'Pretendard-Medium';
  cursor: pointer;
  transition: all 0.1s ease-in-out;

  /* 모바일: 보이는 크기는 그대로 두고 누르는 영역만 넓힘. 위아래는 옆 줄에 닿지 않게 (#579) */
  @media (max-width: 768px) {
    font-size: 0.65em;
    position: relative;
    &::after {
      content: '';
      position: absolute;
      inset: -5px -7px -5px -12px;
    }
  }
`;

const Text = styled.div`
  color: var(--RIU_Monochrome-300, #696C7E);
  font-family: 'Pretendard-Medium';
  font-size: 0.875em;
  line-height: 130%;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const Option = styled.span`
  font-family: 'Pretendard-Bold';
`;

const SignupButton = styled.button`
  all: unset;
  border: none;
  display: flex;
  height: 3.125em;
  justify-content: center;
  align-items: center;
  gap: 0.625em;
  align-self: stretch;
  border-radius: 2.5em;
  background: ${({ disabled }) =>
    disabled
      ? "var(--RIU_Monochrome-40, #DFDFE6);"
      : "var(--RIU_Primary-Gradient-02, linear-gradient(282deg, #5B6ACC 0%, #718FF2 100%))"};
  cursor: ${({ disabled }) => (disabled ? "default" : "pointer")};
  pointer-events: ${({ disabled }) => (disabled ? "none" : "auto")};
  position: relative;
  overflow: hidden;
  transition: all 0.2s ease-in-out;

  &::before {
    content: "";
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
    opacity: ${({ disabled }) => (disabled ? "0" : "0.5")};
  }

  @media (max-width: 768px) {
    height: 2.5em;
  }
`;

const SignupText = styled.div<{ disabled: boolean }>`
  color: ${({ disabled }) => (disabled ? "var(--RIU_Monochrome-100, #818496)" : "#FFF")};
  font-family: 'Pretendard-Bold';
  line-height: 130%;
  z-index: 1;
  transition: all 0.2s ease-in-out;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;
