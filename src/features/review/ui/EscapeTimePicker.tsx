import styled from "styled-components";
import type { ChangeEvent } from 'react';

export type EscapeTimeValue = { min: number; sec: number };
type EscapeTimePickerProps = {
  disabled?: boolean;
  value?: EscapeTimeValue;
  onChange: (value: EscapeTimeValue) => void;
};
type DisabledProps = { $disabled?: boolean };

export default function EscapeTimePicker({ disabled, value = { min: 0, sec: 0 }, onChange }: EscapeTimePickerProps) {

  const handleMinuteChange = (e: ChangeEvent<HTMLInputElement>) => {
    let input = e.target.value.replace(/\D/g, "");
    let min = parseInt(input, 10);
    if (isNaN(min)) min = 0;
    if (min > 59) min = 59; 
    onChange({ ...value, min });
  };

  const handleSecondChange = (e: ChangeEvent<HTMLInputElement>) => {
    let input = e.target.value.replace(/\D/g, "");
    let sec = parseInt(input, 10);
    if (isNaN(sec)) sec = 0;
    if (sec > 59) sec = 59;
    onChange({ ...value, sec });
  };

  return (
    <Box1>  
      <Containor>
        <TimeInput
          $disabled={disabled}
          type="text"
          inputMode="numeric"
          placeholder="0"
          disabled={disabled}
          value={value.min || ""}
          onChange={handleMinuteChange}
        />
      </Containor>

      <BoxText $disabled={disabled}>분</BoxText>

      <Containor>
        <TimeInput
          $disabled={disabled}
          type="text"
          inputMode="numeric"
          placeholder="0"
          disabled={disabled}
          value={value.sec || ""}
          onChange={handleSecondChange}
        />
      </Containor>

      <BoxText $disabled={disabled}>초</BoxText>
    </Box1>
  );
}

const Box1 = styled.div`
  display: flex;
  align-items: center;
  gap: 0.625em;
`;

const Containor = styled.div`
  display: flex;
  width: 3.75em;
  height: 2.25em;
  padding: 0.625em 0.875em;
  justify-content: space-between;
  align-items: center;
  box-sizing: border-box;
  border-radius: 0.3125em;
  border: 1px solid var(--RIU_Monochrome-60, #C4C6D1);

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    width: 2.5em;
    height: 1.875em;
    padding: 0; /* 16px 숫자가 잘리지 않게 칸 전체를 입력칸으로 쓴다 (#503) */
  }
`;

const TimeInput = styled.input<DisabledProps>`
  font-size: 0.875rem; /* 칸 제목과 같은 14px (#636) */
  font-family: Pretendard-Medium;
  color: ${({ $disabled }) => 
    $disabled ? 'var(--RIU_Monochrome-50, #D6D6DF)' : 
    'var(--RIU_Monochrome-100, #818496)'};
  border: none;
  background: none;
  outline: none;
  appearance: none;
  padding: 0;
  width: 100%;
  height: 100%;
  text-align: center;

  /* 0은 placeholder로 보여 준다. 칸에 0을 넣어 두면 사파리·파이어폭스에서 커서가 0 앞에 놓여 15가 105로 입력된다. */
  &::placeholder {
    color: inherit;
    opacity: 1;
  }

  /* 가운데 정렬이라 입력 중엔 커서가 0과 겹침 → 포커스가 있으면 0을 숨김 (#676) */
  &:focus::placeholder {
    color: transparent;
  }

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 16px; /* 16px보다 작으면 아이폰 사파리가 입력칸을 누를 때 화면을 확대한다 (#503) */
  }
`;
  
const BoxText = styled.div<DisabledProps>`
  display: flex;
  justify-content: center;
  align-items: center;
  color: ${({ $disabled }) => 
    $disabled ? 'var(--RIU_Monochrome-50, #D6D6DF)' : 
    'var(--RIU_Monochrome-100, #818496)'};
  font-family: Pretendard-Medium;
  font-size: 0.75em;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 0.625em;
  }
`;
