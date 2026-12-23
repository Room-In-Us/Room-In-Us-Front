import styled from 'styled-components';
import StarRating from './StarRating';
import { clothOptions, FEEDBACK_TEXT_MAP, ZERO_FEEDBACK_TEXT_MAP } from '../modal/reviewDataList';
import UnselectedIcon from '../../../shared/assets/icons/common/filterIcon/unselected.svg';
import SelectedIcon from '../../../shared/assets/icons/common/filterIcon/selected.svg';
import type { ChangeEventHandler } from 'react';
import type { ThemeReviewRecommendedCloth } from '../../../shared/types/review';
import { pressable } from '../../../shared/utils/pressable';

type InputBoxProps = {
  rateValue: number | null;
  rateOnChange: (value: number) => void;
  label: keyof typeof FEEDBACK_TEXT_MAP;
  placeholder: string;
  value: string;
  onChange: ChangeEventHandler<HTMLTextAreaElement>;
} & ({
  active: true;
  selected: ThemeReviewRecommendedCloth | null;
  handleSelect: (value: ThemeReviewRecommendedCloth | null) => void;
} | {
  active?: false;
  selected?: never;
  handleSelect?: never;
});

export default function InputBox({ rateValue, rateOnChange, label, placeholder, value, onChange, active, selected, handleSelect }: InputBoxProps) {
  return (
    <ItemSection>
      <Wrap4>       
        <ItemText>{label}</ItemText>
        <Asterisk2>*</Asterisk2>
        {rateValue != null ? <ValueText>{`⭐ ${rateValue}`}</ValueText> : null}
      </Wrap4>
      <StarRating
        value={rateValue}
        onChange={rateOnChange}
        feedbackTexts={FEEDBACK_TEXT_MAP[label]}
        zeroText={ZERO_FEEDBACK_TEXT_MAP[label]}
        zeroAtEdge
      />
      <InputWrapper>
        {/* 코멘트 없이 저장된 후기는 수정 진입 시 null로 온다 (#500) */}
        <ThoughtInput placeholder={placeholder} value={value ?? ''} onChange={onChange} maxLength={200} />
        <CharCount>
          <CountText>{(value ?? '').length} / 200</CountText>
        </CharCount>
      </InputWrapper>
      
      {active && (
        <Container2>
        {clothOptions.map((option) => (
          <DropdownItem key={String(option.value)} {...pressable} onClick={() => handleSelect(option.value)} $isSelected={selected === option.value}>
            <RadioIcon src={selected === option.value ? SelectedIcon : UnselectedIcon} alt="radio-icon" />
            <RadioLabel $isSelected={selected === option.value}>{option.label}</RadioLabel>
          </DropdownItem>
        ))}
        </Container2>
      )}
    </ItemSection>
  );
}

const ItemSection = styled.div`
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.625em;
`;

const ItemText = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  text-align: center;
  font-family: Pretendard-Bold;
  font-size: 0.875em;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const InputWrapper = styled.div`
  /* 테두리 상자 안에서 입력란 아래 줄에 글자 수를 두어 스크롤 중에도 겹치지 않게 (#374) */
  display: flex;
  flex-direction: column;
  border-radius: 0.3125em;
  border: 1px solid var(--RIU_Monochrome-60, #C4C6D1);
  box-sizing: border-box;
  width: 100%;
  height: 7.5em;
`;

const ThoughtInput = styled.textarea`
  padding: 0.625em 0.875em 0;
  width: 100%;
  flex: 1;
  min-height: 0;
  border-radius: 0.3125em;
  border: none;
  box-sizing: border-box;
  resize: none;
  outline: none;
  font-size: 0.875rem; /* 칸 제목과 같은 14px (#636) */
  font-family: Pretendard-Medium;
  line-height: 140%; /* 후기 상세 글과 맞춤 (#629) */
  background: none;
  color: var(--RIU_Monochrome-500, #515467);

  &::placeholder {
    color: var(--RIU_Monochrome-80, #A1A4B5);
  }

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 16px; /* 16px보다 작으면 아이폰 사파리가 입력칸을 누를 때 화면을 확대한다 (#503) */
    padding: 0.3125rem 0.4375rem 0;
    &::placeholder {
      font-size: 0.75rem; /* 8px은 읽기 힘들어 12px (#632) */
    }
  }
`;

const CharCount = styled.div`
  align-self: flex-end;
  padding: 0.25em 0.875em 0.625em;
`;

const CountText = styled.div`
  font-size: 0.75em; /* 10px은 작아서 12px (#640) */
  color: var(--RIU_Monochrome-500, #515467);
  font-family: Pretendard-Regular;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 0.625em; /* 8px은 작아서 10px (#640) */
  }
`;

const DropdownItem = styled.div<{ $isSelected: boolean }>`
  color: var(--RIU_Monochrome-200, #717486);
  cursor: pointer;

  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25em;
`;

export const RadioIcon = styled.img`
  display: flex;
  width: 0.9375em;
  height: 0.9375em;
  justify-content: center;
  align-items: center;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    width: 0.625em;
    height: 0.625em;
  }
`;

export const RadioLabel = styled.div<{ $isSelected: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--RIU_Monochrome-300, #696C7E);
  font-family: Pretendard-Medium;
  font-size: 0.75em;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 0.625em;
  }
`;

const Container2 = styled.div`
  display: flex;
  align-items: center;
  gap: 0.625em;
`;

const Wrap4 = styled.div`
  display: flex;
  align-items: center;
  gap: 0.25em;
`;

const Asterisk2 = styled.div`
  color: var(--RIU_Primary-100, #718FF2);
  text-align: center;
  font-family: Pretendard-Bold;
  font-size: 0.875em;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

// 항목 제목 오른쪽 현재 선택값 (#322)
export const ValueText = styled(Asterisk2)`
  margin-left: 0.25em;
`;
