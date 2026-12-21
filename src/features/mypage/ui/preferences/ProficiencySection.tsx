import styled from "styled-components";
import { useRecoilState } from 'recoil';
import { surveyState } from "../../model/surveyAtom";
import type { ThemeProficiency } from "../../../../shared/types/theme";

function ProficiencySection() {
  // state 관리
  const [survey, setSurvey] = useRecoilState(surveyState);

  // 숙련도 선택 상태
  const selected = survey.proficiency;

  // 숙련도 저장 함수
  const handleSelect = (value: ThemeProficiency) => {
    setSurvey(prev => ({
      ...prev,
      proficiency: prev.proficiency === value ? null : value,
    }));
  };

  return (
    <SectionWrapper>
      {/* 타이틀 */}
      <Title>
        숙련도
      </Title>

      {/* 선택 영역 */}
      <ListWrapper>
        <List>
          <RadioButton
            selected={selected === 'BEGINNER'}
            onClick={() => handleSelect('BEGINNER')}
          />
          방세포 : 0~5방 정도로 아직 방탈출에 대한 느낌을 잘 몰라요!
        </List>
        <List>
          <RadioButton
            selected={selected === 'JUNIOR'}
            onClick={() => handleSelect('JUNIOR')}
          />
          방초보 : 5~20방 정도 경험이 있어 어떤 느낌인지는 알아요!
        </List>
        <List>
          <RadioButton
            selected={selected === 'SENIOR'}
            onClick={() => handleSelect('SENIOR')}
          />
          방중수 : 20~50방 정도의 경험이 있어 무난하게 할 수 있어요!
        </List>
        <List>
          <RadioButton
            selected={selected === 'MASTER'}
            onClick={() => handleSelect('MASTER')}
          />
          방고수 : 50+ 방 정도 경험이 있어 난이도가 상관이 없어요!
        </List>
      </ListWrapper>
    </SectionWrapper>
  )
}

export default ProficiencySection;

// CSS
const SectionWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.25rem;
  align-self: stretch;
`;

const Title = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  font-family: 'Pretendard-Bold';
  font-size: 1.125rem;
  line-height: normal;

  @media (max-width: 768px) {
    font-size: 0.875rem;
  }
`;

const ListWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.25rem;
  align-self: stretch;

  @media (max-width: 768px) {
    gap: 1rem;
  }
`;

// label이라 글자를 눌러도 안쪽 동그라미 버튼이 눌림 (#491, #536)
const List = styled.label`
  display: flex;
  cursor: pointer;
  align-items: center;
  gap: 0.625rem;
  align-self: stretch;
  color: var(--RIU_Monochrome-300, #696C7E);
  font-family: 'Pretendard-Medium';
  font-size: 0.875rem;
  line-height: 130%;

  @media (max-width: 768px) {
    font-size: 0.625rem;
  }
`;

const RadioButton = styled.button<{ selected: boolean }>`
font-size: 1rem;
  all: unset;
  border: 1.5px solid var(--RIU_Primary-100, #718FF2);
  border-radius: 1.875em;
  margin: 0.125em;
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

  @media (max-width: 768px) {
    font-size: 0.75rem;
  }
`;
