import { useLayoutEffect, useRef, useState } from "react";
import styled from "styled-components";
import { useRecoilState } from 'recoil';
import { signupSectionState, nicknameBackupState } from "../model/authAtom";
import { postNicknameAPI } from "../api/authAPI";

type NicknameCheck = { generation: number; inputGeneration: number; nickname: string };

function NicknameSection() {
  // state 관리
  const [nickname, setNickname] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isVisible, setIsVisible] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [, setSignupSection] = useRecoilState(signupSectionState);
  const [nicknameBackup, setNicknameBackup] = useRecoilState(nicknameBackupState);
  const mountedNickname = useRef(false);
  const currentNickname = useRef(nickname);
  const inputGeneration = useRef(0);
  const checkGeneration = useRef(0);
  const pendingCheck = useRef<NicknameCheck | null>(null);
  const verifiedInput = useRef<{ generation: number; nickname: string } | null>(null);

  useLayoutEffect(() => {
    mountedNickname.current = true;
    return () => {
      mountedNickname.current = false;
      checkGeneration.current += 1;
      pendingCheck.current = null;
      verifiedInput.current = null;
    };
  }, []);

  const isVerifiedInput = () => mountedNickname.current
    && verifiedInput.current?.generation === inputGeneration.current
    && verifiedInput.current.nickname === currentNickname.current
    && currentNickname.current.trim() !== '';
  const canProceed = nicknameBackup === nickname.trim() && isVerifiedInput();

  // 닉네임 중복 검사 실행
  const handleNicknameCheck = async () => {
    if (!mountedNickname.current || !currentNickname.current.trim() || pendingCheck.current !== null) return;
    const operation: NicknameCheck = {
      generation: ++checkGeneration.current,
      inputGeneration: inputGeneration.current,
      nickname: currentNickname.current,
    };
    pendingCheck.current = operation;
    setIsChecking(true);
    const isCurrent = () => mountedNickname.current && pendingCheck.current === operation
      && checkGeneration.current === operation.generation && inputGeneration.current === operation.inputGeneration
      && currentNickname.current === operation.nickname;
    try {
      const response = await postNicknameAPI({ nickname: operation.nickname.trim() });
      if (!isCurrent()) return;

      if (response.isAvailable === false) {
        verifiedInput.current = null;
        setErrorMessage("이미 존재하는 닉네임입니다.");
        setIsVisible(true);
        setNicknameBackup("");
      } else {
        verifiedInput.current = { generation: operation.inputGeneration, nickname: operation.nickname };
        setErrorMessage("사용 가능한 닉네임입니다.");
        setIsVisible(true);
        setNicknameBackup(operation.nickname.trim());
      }

    } catch (error) {
      if (!isCurrent()) return;
      console.error("닉네임 중복 검사 중 오류 발생:", error);
      setErrorMessage("닉네임 중복 검사 중 오류가 발생했습니다.");
      setIsVisible(true);
    } finally {
      if (pendingCheck.current === operation) pendingCheck.current = null;
      if (mountedNickname.current && pendingCheck.current === null) setIsChecking(false);
    }
  };

  // 섹션 넘어가기
  const handleNextSection = async () => {
    if (!isVerifiedInput()) return;
    setSignupSection("agree");
  }

  return (
    <SectionWrapper>
      <InputSection>
        <PageNumber>
          1/2
        </PageNumber>
        <TextWrapper>
          <Title>반가워요!</Title>
          <Description>방탈출 예약을 쉽고 편리하게 도와주는 루미너스입니다 :&#41;</Description>
        </TextWrapper>
        <NicknameWrapper>
          <InputText>닉네임</InputText>
          <InputWrapper>
            <StyledInput
              maxLength={10}
              placeholder="닉네임을 입력하세요."
              value={nickname}
              onChange={(e) => {
                const value = e.target.value.slice(0, 10);
                if (value !== currentNickname.current) {
                  currentNickname.current = value;
                  inputGeneration.current += 1;
                  pendingCheck.current = null;
                  verifiedInput.current = null;
                  setIsChecking(false);
                }
                setNickname(value);
                // 닉네임 백업값이 존재하고, 현재 입력값이 백업값과 다르면 초기화
                if (nicknameBackup && value !== nicknameBackup) {
                  setNicknameBackup("");
                  setIsVisible(false);
                }
                // 에러메시지 떠 있을 경우 에러메시지 감추기
                if (isVisible) {
                  setIsVisible(false);
                }
              }}
              onKeyDown={(e) => {
                // 한글 조합을 확정하는 Enter는 검사로 보지 않는다 (마이페이지 닉네임과 같음)
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Enter') handleNicknameCheck();
              }}
            />
            <NicknameCheckButton onClick={handleNicknameCheck} disabled={!nickname.trim() || isChecking}>닉네임 중복 검사</NicknameCheckButton>
          </InputWrapper>
        </NicknameWrapper>
        <ErrorMessage isVisible={isVisible} isSuccess={nicknameBackup.trim()}>{errorMessage}</ErrorMessage>
      </InputSection>

      <LoginButton onClick={handleNextSection} disabled={!canProceed}>
        <LoginText disabled={!canProceed}>다음으로</LoginText>
      </LoginButton>
    </SectionWrapper>
  )
}

export default NicknameSection;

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

const InputSection = styled.div`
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

const TextWrapper = styled.div`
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

const NicknameWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.625em;
`;

const InputText = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  font-family: 'Pretendard-Bold';
  font-size: 0.875em;
  line-height: 130%;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const InputWrapper = styled.div`
  height: 2.5em;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const StyledInput = styled.input`
  border: none;
  border-bottom: 1px solid var(--RIU_Monochrome-300, #696C7E);
  width: 68%;
  height: 100%;
  font-size: 0.875em;
  outline: none;

  &::placeholder {
    color: var(--Grayscale-200, #C6C5D7);
    font-family: 'Pretendard-Medium';
    line-height: 130%;
    color: var(--RIU_Monochrome-70, #B3B6C3);
  }

  @media (max-width: 768px) {
    width: 52%;
    font-size: 16px; /* 16px보다 작으면 아이폰 사파리가 입력칸을 누를 때 화면을 확대한다 (#503) */
    &::placeholder {
      font-size: 0.6428rem;
    }
  }
`;

const NicknameCheckButton = styled.button`
  all: unset;
  border-radius: 0.7142em;
  width: 8.2857em;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background: ${({ disabled }) =>
    disabled
      ? "var(--RIU_Monochrome-40, #DFDFE6)"
      : "var(--RIU_Primary-100, #718FF2)"};
  cursor: ${({ disabled }) => (disabled ? "default" : "pointer")};
  pointer-events: ${({ disabled }) => (disabled ? "none" : "auto")};
  color: ${({ disabled }) => (disabled ? "var(--RIU_Monochrome-100, #818496)" : "var(--RIU_Monochrome-10, #F9F9FB)")};
  font-family: 'Pretendard-Bold';
  font-size: 0.875em;
  line-height: 130%;
  transition: all 0.2s ease-in-out;
`;

const LoginButton = styled.button`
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
      ? "var(--RIU_Monochrome-40, #DFDFE6)"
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

const LoginText = styled.div<{ disabled: boolean }>`
  color: ${({ disabled }) => (disabled ? "var(--RIU_Monochrome-100, #818496)" : "#FFF")};
  font-family: 'Pretendard-Bold';
  line-height: 130%;
  z-index: 1;
  transition: all 0.2s ease-in-out;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const ErrorMessage = styled.div<{ isVisible: boolean; isSuccess: string }>`
  margin-top: 0.625em;
  color: ${(props) => (props.isSuccess ? "var(--RIU_Primary-100, #718FF2)" : "#ED2222")};
  font-family: 'Pretendard-Medium';
  font-size: 0.75em;
  line-height: normal;
  visibility: ${(props) => (props.isVisible ? "visible" : "hidden")};
  opacity: ${(props) => (props.isVisible ? "1" : "0")};
  transition: opacity 0.2s ease-in-out;
`;
