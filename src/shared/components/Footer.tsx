import styled from "styled-components";
import type { FC } from "react";
import { pressable } from "../utils/pressable";
import InstagramIcon from "../assets/icons/common/instagramIcon.svg?react";
import EmailIcon from "../assets/icons/common/emailIcon.svg?react";
// import KakaoTalkIcon from "../assets/icons/common/kakaoTalkIcon.svg?react";

type FooterProps = Record<string, never>;

const Footer: FC<FooterProps> = () => {

  return (
    <FooterWrapper>
      <LeftWrapper>
        <StyledButton {...pressable} onClick={() => window.open('/terms', '_blank', 'width=600,height=800')}>이용약관</StyledButton>
        <Divider>|</Divider>
        <StyledButton {...pressable} onClick={() => window.open('/privacy', '_blank', 'width=600,height=800')}>개인정보 처리방침</StyledButton>
        <Divider>|</Divider>
        <StyledButton {...pressable} onClick={() => window.open('https://www.notion.so/2da2f8c6055280bf9b9cee64427d1468?pvs=106', '_blank')}>문의하기</StyledButton>
      </LeftWrapper>
      <RightWrapper>
        <StyledInstagramIcon {...pressable} aria-label="인스타그램" onClick={() => window.open('https://www.instagram.com/room.in.us_official/', '_blank')}/>
        <StyledEmailIcon {...pressable} aria-label="이메일" onClick={() => window.open('mailto:roominus.official@gmail.com')}/>
        {/* <StyledKakaoTalkIcon/> */}
      </RightWrapper>
    </FooterWrapper>
  )
};

export default Footer;

// CSS
const FooterWrapper = styled.div`
  border-top: 1px solid var(--Neutral-Palette-Byte-Black-40, #C5C4D5);
  width: 100%;
  height: 2.375rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--Neutral-Palette-Byte-Black-0, #FEFDFF);
`;

const LeftWrapper = styled.div`
  margin-left: 3.75rem;
  display: flex;
  align-items: center;
`;

const StyledButton = styled.p`
  margin: 0; /* p 기본 여백 때문에 푸터 높이를 넘어 짧은 화면(404)에 세로 스크롤이 생김 (#459) */
  color: var(--Neutral-Palette-Byte-Black-200, #676676);
  font-size: 0.75rem;
  font-family: Pretendard-Bold;
  line-height: 1.125rem;
  text-decoration-line: underline;
  text-decoration-style: solid;
  text-decoration-skip-ink: none;
  text-decoration-thickness: auto;
  text-underline-offset: auto;
  text-underline-position: from-font;
  cursor: pointer;
`;

const Divider = styled.div`
  margin: 0 0.625rem;
  color: #B6B5C7;
  font-size: 0.85rem;
`;

const RightWrapper = styled.div`
  margin-right: 3.75rem;
  display: flex;
  align-items: center;
  gap: 0.875rem;
`;

const StyledInstagramIcon = styled(InstagramIcon)`
  color: var(--Neutral-Palette-Byte-Black-200, #676676);
  cursor: pointer;
`;

const StyledEmailIcon = styled(EmailIcon)`
  color: var(--Neutral-Palette-Byte-Black-200, #676676);
  cursor: pointer;
`;

// const StyledKakaoTalkIcon = styled(KakaoTalkIcon)`
//   cursor: pointer;
// `;