import styled from "styled-components";
import { pressable } from "../../../shared/utils/pressable";
import { useRecoilState, useSetRecoilState } from 'recoil';
import { surveySectionState, surveyState, modalState } from "../model/surveyAtom";
import RightArrow from "../../../shared/assets/icons/common/arrow/rightArrow.svg?react";
import LeftArrow from "../../../shared/assets/icons/common/arrow/leftArrow.svg?react";
import SurveyImage from "../../../shared/assets/images/survey/surveyImage5.png";
import type { PreferenceHorrorPosition } from "../../../shared/types/preference";

function SurveyPositionSection() {
  // state 관리
  const [survey, setSurvey] = useRecoilState(surveyState);
  const [, setSurveySection] = useRecoilState(surveySectionState);
  const setModal = useSetRecoilState(modalState);

  // 포지션 선택 상태
  const selected = survey.horrorPos;

  // 포지션 선택 함수
  const handleSelect = (value: PreferenceHorrorPosition) => {
    setSurvey(prev => ({
      ...prev,
      horrorPos: prev.horrorPos === value ? null : value
    }));
  };

  return (
    <SectionWrapper>
      <ContentWrapper>
        <ArrowWrapper>
          <StyledLeftArrow {...pressable} aria-label="이전 단계" onClick={() => setSurveySection("preference")}/>
          <PageNumber>
            5/6
          </PageNumber>
          <StyledRightArrow {...pressable} aria-label="다음 단계" onClick={() => setSurveySection("info")}/>
        </ArrowWrapper>
        <StyeldSurveyImage src={SurveyImage}/>
        <TitleWrapper>
          <Title>
            나의 공포테마 포지션은?
          </Title>
          <Description>
            <div>공포 테마에서 나는?</div>
            <div>선두에서 이끄는 용자 vs. 뒤에서 숨어있는 생존자</div>
          </Description>
        </TitleWrapper>

        {/* 선택 영역 */}
        <ListWrapper>
          {([
            { label: '탱', value: 'FEARLESS', description: '공포 구간도 주저 없이! 웬만한 공포 연출엔 안 놀라요.' },
            { label: '쫄탱', value: 'FEARFUL_TANK', description: '떨면서도 탱 역할을 수행할 순 있어요.' },
            { label: '마지모탱', value: 'RELUCTANT_TANK', description: '나서기는 무섭지만 떠밀려서 어쩔 수 없이 가요.' },
            { label: '변쫄', value: 'NERVOUS', description: '공포 테마가 무섭지만 계속 하고 싶어요.' },
            { label: '쫄', value: 'SCARED', description: '공포 테마는 무서워서 잘 못해요.' },
            { label: '극쫄', value: 'EXTREME_SCARED', description: '공포가 아니어도 웬만한 테마는 무서워요.' },
          ] satisfies { label: string; value: PreferenceHorrorPosition; description: string }[]).map((item) => (
            <List key={item.value}>
              <RadioButton
                selected={selected === item.value}
                onClick={() => handleSelect(item.value)}
              />
              {item.label} : {item.description}
            </List>
          ))}
        </ListWrapper>
      </ContentWrapper>

      <ButtonWrapper>
        <StyledButton onClick={() => setSurveySection("info")} isPass={!selected}>
          <ButtonText isPass={!selected}>{selected ? '다음으로' : '질문 넘기기'}</ButtonText>
        </StyledButton>
        <MainButton {...pressable} onClick={() => setModal(true)}>
          루미너스 메인으로 이동하기
        </MainButton>
      </ButtonWrapper>
    </SectionWrapper>
  )
}

export default SurveyPositionSection;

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
    height: 43.75em;
  }
`;

const ContentWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5625em;
  align-self: stretch;

  @media (max-width: 768px) {
    gap: 1.25em;
  }
`;

const ArrowWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  align-self: stretch;
`;

const StyledLeftArrow = styled(LeftArrow)`
  width: 1.25em;
  height: 1.25em;
  cursor: pointer;
`;
const StyledRightArrow = styled(RightArrow)`
  width: 1.25em;
  height: 1.25em;
  cursor: pointer;
`;

const PageNumber = styled.div`
  color: var(--RIU_Monochrome-200, #717486);
  font-family: 'Pretendard-Bold';
  line-height: 130%;

  @media(max-width: 768px) {
    font-size: 0.75em;
  }
`;

const StyeldSurveyImage = styled.img`
  height: 15em;

  @media(max-width: 768px) {
    height: 11.875em;
  }
`;

const TitleWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.62em;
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
  display: flex;
  flex-direction: column;
  align-items: center;

  @media(max-width: 768px) {
    font-size: 0.75em;
  }
`;

const ListWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.25em;
  align-self: stretch;

  @media(max-width: 768px) {
    gap: 1em;
  }
`;

// label이라 글자를 눌러도 안쪽 동그라미 버튼이 눌림 (#491)
const List = styled.label`
  display: flex;
  cursor: pointer;
  align-items: center;
  gap: 0.625em;
  align-self: stretch;
  color: var(--RIU_Monochrome-300, #696C7E);
  font-family: 'Pretendard-Medium';
  font-size: 0.875em;
  line-height: 130%;

  @media(max-width: 768px) {
    font-size: 0.65em;
    line-height: 100%;
  }
`;

const RadioButton = styled.button<{ selected: boolean }>`
  all: unset;
  border: 1.5px solid var(--RIU_Primary-100, #718FF2);
  border-radius: 1.875em;
  width: 1em;
  height: 1em;
  position: relative;
  cursor: pointer;

  &::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 0.5em;
    height: 0.5em;
    background-color: var(--RIU_Primary-100, #718FF2);
    border-radius: 1.875em;
    transform: translate(-50%, -50%);
    opacity: ${props => (props.selected ? 1 : 0)};
    transition: opacity 0.2s ease-in-out;
  }

  @media(max-width: 768px) {
    border-width: 1px;
  }
`;

const ButtonWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.25em;
  align-self: stretch;

  @media (max-width: 768px) {
    gap: 0.625em;
  }
`;

const StyledButton = styled.button<{ isPass: boolean }>`
  all: unset;
  border: none;
  display: flex;
  height: 3.125em;
  justify-content: center;
  align-items: center;
  gap: 0.625em;
  align-self: stretch;
  border-radius: 2.5em;
  background: ${(props) =>
  (props.isPass)
      ? "var(--RIU_Monochrome-40, #DFDFE6)"
      : "var(--RIU_Primary-Gradient-02, linear-gradient(282deg, #5B6ACC 0%, #718FF2 100%))"};
  cursor: pointer;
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
    opacity: ${(props) => (props.isPass ? "0" : "0.5")};
  }

  @media (max-width: 768px) {
    height: 2.5em;
  }
`;

const ButtonText = styled.div<{ isPass: boolean }>`
  color: ${(props) => (props.isPass ? "var(--RIU_Monochrome-100, #818496)" : "#F9F9FB")};
  font-family: 'Pretendard-Bold';
  line-height: 130%;
  z-index: 1;
  transition: all 0.2s ease-in-out;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const MainButton = styled.div`
  color: var(--RIU_Monochrome-200, #717486);
  font-family: 'Pretendard-Medium';
  font-size: 0.875em;
  line-height: 130%;
  text-decoration-line: underline;
  text-decoration-style: solid;
  text-decoration-skip-ink: auto;
  text-decoration-thickness: auto;
  text-underline-offset: auto;
  text-underline-position: from-font;
  cursor: pointer;

  @media (max-width: 768px) {
    font-size: 0.625em;
  }
`;
