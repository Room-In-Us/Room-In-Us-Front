import { useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import styled from "styled-components";
import StarIcon from "../../../shared/assets/icons/reviewWrite/star.svg";
import EmptyStar from "../../../shared/assets/icons/reviewWrite/starEmpty.svg";
import HalfStar from '../../../shared/assets/icons/reviewWrite/starhalf.svg';
import { FEEDBACK_TEXT } from "../modal/reviewDataList";
import { pressable } from '../../../shared/utils/pressable';

type StarRatingProps = {
  value?: number | null;
  onChange?: (value: number) => void;
  feedbackTexts?: string[];
  // 있으면 「없음」(0점) 선택을 허용하고 0점일 때 이 문구를 보여준다 (#328)
  zeroText?: string;
  // true면 「없음」 버튼 없이 첫 별 왼쪽 영역 탭/hover, 왼쪽 끝까지 드래그, ←/Home 키로 0점을 고른다 (#342)
  zeroAtEdge?: boolean;
};

export default function StarRating({ value = 0, onChange, feedbackTexts, zeroText, zeroAtEdge }: StarRatingProps) {
  const [hovered, setHovered] = useState<number | null>(null);

  const handleMouseEnter = (value: number) => setHovered(value);
  const handleMouseLeave = () => setHovered(null);
  const handleClick = (val: number) => onChange?.(val);

  const rating = hovered !== null ? hovered : value;
  const dragging = useRef(false);
  const edge = Boolean(zeroText && zeroAtEdge);
  const min = edge ? 0 : 0.5;

  // 별 영역 안의 가로 위치를 0.5 단위 점수로 바꾼다. 왼쪽 끝을 벗어나면 최소값(0점 허용 시 0)
  const valueFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    const ratio = width > 0 ? (e.clientX - left) / width : 0;
    if (ratio <= 0) return min;
    return Math.min(5, Math.max(0.5, Math.ceil(ratio * 10) / 2));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setHovered(null);
    handleClick(valueFromPointer(e));
  };
  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) handleClick(valueFromPointer(e));
  };
  const handlePointerEnd = () => { dragging.current = false; };

  // 슬라이더 키보드 조작: ←/↓ 0.5 감소, →/↑ 0.5 증가, Home 최소값(0점 허용 시 0), End 5
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let next: number;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = value == null ? min : Math.max(min, value - 0.5);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = value == null ? 0.5 : Math.min(5, value + 0.5);
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = 5;
    else return;
    e.preventDefault();
    handleClick(next);
  };

  // 0점 허용 별점은 별 묶음 전체가 슬라이더라 칸은 키보드에서 빼고, 그 외엔 칸마다 「n점」 버튼 (#576)
  const halfProps = (v: number) => (edge ? {} : { ...pressable, 'aria-label': `${v}점`, 'aria-pressed': value === v });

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
          <Half {...halfProps(val - 0.5)} onClick={() => handleClick(val - 0.5)} onMouseEnter={() => handleMouseEnter(val - 0.5)} />
          {/* 오른쪽 반 클릭: 정수 단위 */}
          <Half {...halfProps(val)} $right onClick={() => handleClick(val)} onMouseEnter={() => handleMouseEnter(val)} />
          <StarImg src={icon} alt="" onMouseLeave={handleMouseLeave} />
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
      <Stars
        onMouseLeave={handleMouseLeave}
        {...(edge && {
          role: 'slider',
          tabIndex: 0,
          'aria-label': '별점',
          'aria-valuemin': min,
          'aria-valuemax': 5,
          'aria-valuenow': value ?? undefined,
          'aria-valuetext': feedbackText.trim() || undefined,
          onPointerDown: handlePointerDown,
          onPointerMove: handlePointerMove,
          onPointerUp: handlePointerEnd,
          onPointerCancel: handlePointerEnd,
          onKeyDown: handleKeyDown,
        })}
      >
        {edge && (
          <ZeroZone onClick={() => handleClick(0)} onMouseEnter={() => handleMouseEnter(0)} />
        )}
        {zeroText && !edge && (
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
  touch-action: pan-y;
  user-select: none;

  &:focus-visible {
    outline: 2px solid var(--RIU_Primary-100, #718FF2);
    outline-offset: 0.25em;
    border-radius: 5px;
  }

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

// 첫 별 왼쪽 바깥의 투명한 탭 영역: 누르면 0점 (레이아웃은 밀지 않음)
const ZeroZone = styled.div`
  position: absolute;
  top: 0;
  left: -1.5em;
  width: 1.5em;
  height: 100%;
  z-index: 1;
  cursor: pointer;
`;
