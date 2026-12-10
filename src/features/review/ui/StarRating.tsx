import { useState } from "react";
import styled from "styled-components";
import StarIcon from "../../../shared/assets/icons/reviewWrite/star.svg";
import EmptyStar from "../../../shared/assets/icons/reviewWrite/starEmpty.svg";
import HalfStar from '../../../shared/assets/icons/reviewWrite/starhalf.svg';
import { FEEDBACK_TEXT } from "../modal/reviewDataList";

type StarRatingProps = {
  value?: number | null;
  onChange?: (value: number) => void;
  feedbackTexts?: string[];
  // 있으면 「없음」(0점) 선택을 허용하고 0점일 때 이 문구를 보여준다 (#328)
  zeroText?: string;
};

export default function StarRating({ value = 0, onChange, feedbackTexts, zeroText }: StarRatingProps) {
  const [hovered, setHovered] = useState<number | null>(null);

  const handleMouseEnter = (value: number) => setHovered(value);
  const handleMouseLeave = () => setHovered(null);
  const handleClick = (val: number) => onChange?.(val);

  const rating = hovered !== null ? hovered : value;

  const renderStars = () => {
    return Array.from({ length: 5 }, (_, i) => {
      const val = i + 1;
      let icon: string;
      if (rating !== null && rating >= val) icon = StarIcon;
      else if (rating !== null && rating >= val - 0.5) icon = HalfStar;
      else icon = EmptyStar;

      return (
        <StarWrapper key={i}>
          {/* 왼쪽 반 클릭: 0.5 단위 */}
          <Half onClick={() => handleClick(val - 0.5)} onMouseEnter={() => handleMouseEnter(val - 0.5)} />
          {/* 오른쪽 반 클릭: 정수 단위 */}
          <Half $right onClick={() => handleClick(val)} onMouseEnter={() => handleMouseEnter(val)} />
          <StarImg src={icon} onMouseLeave={handleMouseLeave} />
        </StarWrapper>
      );
    });
  };

  const texts = feedbackTexts?.length ? feedbackTexts : FEEDBACK_TEXT;

  const feedbackText = rating !== null && rating > 0
    ? texts[Math.round(rating * 2) - 1]
    : rating === 0 && zeroText ? zeroText : '\u00A0';

  return (
    <Container>
      <Stars onMouseLeave={handleMouseLeave}>
        {zeroText && (
          <ZeroButton type="button" $selected={value === 0} onClick={() => handleClick(0)} onMouseEnter={() => handleMouseEnter(0)}>
            없음
          </ZeroButton>
        )}
        {renderStars()}
      </Stars>
      <FeedbackText>{feedbackText}</FeedbackText>
    </Container>
  );
}

const Container = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 0.5em;
`;

const StarWrapper = styled.div`
  position: relative;
`;

const Stars = styled.div`
  display: flex;
  align-items: center;
  position: relative;
  gap: 0.375em;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    gap: 0.25em;
  }
`;

const StarImg = styled.img`
  width: 1.6875em;
  height: 1.6875em;
  pointer-events: none;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    width: 1.25em;
    height: 1.25em;
  }
`;

const FeedbackText = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  color: var(--RIU_Monochrome-100, #818496);
  font-family: Pretendard-Medium;
  font-size: 0.75em;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 0.625em;
  }
`;

const Half = styled.div<{ $right?: boolean }>`
  position: absolute;
  top: 0;
  ${({ $right }) => $right ? "left: 50%;" : "left: 0;"}
  width: 50%;
  height: 100%;
  z-index: 1;
  cursor: pointer;
`;

const ZeroButton = styled.button<{ $selected: boolean }>`
  padding: 0.25em 0.5em;
  border-radius: 0.3125em;
  border: 1px solid ${({ $selected }) => ($selected ? 'var(--RIU_Primary-100, #718FF2)' : 'var(--RIU_Monochrome-60, #C4C6D1)')};
  background: none;
  color: ${({ $selected }) => ($selected ? 'var(--RIU_Primary-100, #718FF2)' : 'var(--RIU_Monochrome-100, #818496)')};
  font-family: Pretendard-Medium;
  font-size: 0.75em;
  cursor: pointer;

  @media (max-width: 768px) {
    font-size: 0.625em;
  }
`;
