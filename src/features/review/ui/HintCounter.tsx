import styled from "styled-components";
import Plus from "../../../shared/assets/icons/reviewWrite/plus.svg";
import Minus from "../../../shared/assets/icons/reviewWrite/minus.svg";
import DisabledPlus from "../../../shared/assets/icons/reviewWrite/disabledplus.svg";
import DisabledMinus from "../../../shared/assets/icons/reviewWrite/disabledminus.svg";
import { pressable } from '../../../shared/utils/pressable';

type HintCounterProps = { disabled?: boolean; value?: number; onChange: (value: number) => void };
type DisabledProps = { $disabled?: boolean };

export default function HintCounter({disabled, value = 0, onChange}: HintCounterProps) {

  // 증감 핸들러
  const increase = () => {
    if (!disabled) onChange(value + 1);
  }
  const decrease = () => {
    if (!disabled) onChange(Math.max(0, value - 1));
  }

  return (
    <HintNumWrapper $disabled={disabled}>
      <PlusMinusIcon {...pressable} src={disabled ? (DisabledMinus) : (Minus)} alt="힌트 수 줄이기" onClick={decrease} $disabled={disabled} />
      <HintNumBox $disabled={disabled}>
        <NumText $disabled={disabled}>{value}</NumText>
      </HintNumBox>
      <PlusMinusIcon {...pressable} src={disabled ? (DisabledPlus) : (Plus)} alt="힌트 수 늘리기" onClick={increase} $disabled={disabled} />
    </HintNumWrapper>
  );
}

const HintNumWrapper = styled.div<DisabledProps>`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  pointer-events: ${({ $disabled }) => $disabled ? 'none' : 'auto'};
`;

const HintNumBox = styled.div<DisabledProps>`
  display: flex;
  width: 5em;
  padding: 0.625em 0.875em;
  justify-content: center;
  align-items: center;

  border-radius: 0.3125em;
  border: 1px solid var(--RIU_Monochrome-60, #C4C6D1);
  box-sizing: border-box;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    width: 3.75em;
    height: 1.875em;
  }
`;

const PlusMinusIcon = styled.img<DisabledProps>`
  display: flex;
  width: 1.875em;
  height: 1.875em;
  justify-content: center;
  align-items: center;
  cursor: ${({ $disabled }) => $disabled ? 'not-allowed' : 'pointer'};

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    width: 1.5625em;
    height: 1.5625em;
  }
`;

const NumText = styled.div<DisabledProps>`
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
