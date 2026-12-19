import styled from "styled-components";
import PropTypes from 'prop-types';
import type { MouseEventHandler } from 'react';
import { pressable } from '../../../shared/utils/pressable';

type SurveyTagProps = {
  item: string;
  selected?: boolean;
  onClick?: MouseEventHandler<HTMLDivElement>;
  disabled?: boolean;
};

function SurveyTag({ item, selected, onClick, disabled }: SurveyTagProps) {
  return (
    <TagWrapper
      {...pressable}
      tabIndex={disabled ? -1 : 0}
      aria-pressed={!!selected}
      aria-disabled={disabled || undefined}
      onClick={!disabled ? onClick : undefined}
      selected={selected}
    >
      {item}
    </TagWrapper>
  )
}

// PropTypes 정의 (eslint 에러 방지)
SurveyTag.propTypes = {
  item: PropTypes.string.isRequired,
  selected: PropTypes.bool,
  onClick: PropTypes.func,
  disabled: PropTypes.bool,
};

export default SurveyTag;

// CSS
const TagWrapper = styled.div<{ selected?: boolean; disabled?: boolean }>`
  border: 1px solid var(--RIU_Primary-100, #718FF2);
  border-radius: 1.7143em;
  padding: 1em 1.14286em;
  box-sizing: border-box;
  display: flex;
  height: 2.3571em;
  justify-content: center;
  align-items: center;
  gap: 0.625em;
  font-family: 'Pretendard-Regular';
  font-size: 0.875em;
  font-weight: 400;
  line-height: 1.42857em;
  letter-spacing: -0.025em;
  cursor: pointer;
  background-color: ${({ selected }) => selected ? '#718FF2' : 'transparent'};
  color: ${({ selected }) => selected ? '#F9F9FB' : '#718FF2'};
  pointer-events: ${({ disabled }) => disabled ? 'none' : 'auto'};
  opacity: ${({ disabled }) => disabled ? 0.4 : 1};
  transition: all 0.1s ease-in-out;

  @media (max-width: 768px) {
    font-size: 0.7143em;
  }
`;
