import React, { useEffect, useState } from "react";
import styled from "styled-components";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Calendar from "../../../shared/assets/icons/reviewWrite/date.svg";
import DropDown from "../../../shared/assets/icons/common/arrow/downArrow.svg?react";
import { useRecoilState } from "recoil";
import { reviewStateFamily } from "../../themeDetail/model/reviewAtom";
import { ko } from 'date-fns/locale';
import LeftArrow from '../../../shared/assets/icons/common/arrow/leftArrow.svg?react';
import RightArrow from '../../../shared/assets/icons/common/arrow/rightArrow.svg?react';
import { format, isValid, parse } from "date-fns";
import type { Dayjs } from 'dayjs';
import type { DatePickerProps } from 'react-datepicker';
import type { ReviewDraftParameter } from '../../themeDetail/model/reviewAtom';
import { pressable } from '../../../shared/utils/pressable';

type VisitDateValue = Date | Dayjs | string | null;
type VisitDatePickerProps = {
  disabled?: boolean;
  themeId?: ReviewDraftParameter;
  onChange?: (date: Date) => void;
  value?: VisitDateValue;
  maxDate?: Date; // 후기는 오늘까지만 (일정 관리는 미래 날짜도 선택)
};
type CustomDateInputProps = { disabled?: boolean; value?: string; onToggle?: () => void };
type DisabledProps = { $disabled?: boolean };
type SingleDatePickerProps = Extract<DatePickerProps, { selectsRange?: never; selectsMultiple?: never }>;

const toSafeDate = (input: VisitDateValue | undefined): Date | null => {
  if (!input) return null;

  if (input instanceof Date) {
    return isValid(input) ? input : null;
  }

  // dayjs 객체 대응
  if (typeof input === "object" && typeof input.toDate === "function") {
    const converted = input.toDate();
    return converted instanceof Date && isValid(converted) ? converted : null;
  }

  if (typeof input === "string") {
    const dashed = parse(input, "yyyy-MM-dd", new Date());
    if (isValid(dashed)) return dashed;

    const dotted = parse(input, "yyyy.MM.dd", new Date());
    if (isValid(dotted)) return dotted;

    const native = new Date(input);
    return isValid(native) ? native : null;
  }

  return null;
};

const CustomDateInput = React.forwardRef<HTMLButtonElement, CustomDateInputProps>(({ disabled, value, onToggle }, ref) => {
  const toggleEventRef = React.useRef<string | null>(null);

  const formatDate = (rawValue: string | undefined) => {
    const date = toSafeDate(rawValue);
    if (!date) return "날짜 선택";
    return format(date, "yyyy.MM.dd");
  };

  const handlePointerDown = (e: React.SyntheticEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (disabled) return;

    // 한 번 누르면 pointerdown → touchstart → mousedown이 이어서 온다. 처음 받은 종류의 이벤트로만 여닫는다.
    toggleEventRef.current ??= e.type;
    if (toggleEventRef.current !== e.type) return;
    onToggle?.();
  };

  return(
  <DateBox
    type="button"
    $disabled={disabled}
    onPointerDown={handlePointerDown}
    onMouseDown={handlePointerDown}
    onTouchStart={handlePointerDown}
    ref={ref}
  >
    <Wrap>
      <DateIcon src={Calendar} />
      <DateBoxText $disabled={disabled}>{formatDate(value)}</DateBoxText>
    </Wrap>
    <DropDownIcon />
  </DateBox>
  );
});

// eslint 에러 방지
CustomDateInput.displayName = "CustomDateInput";

export default function VisitDatePicker({ disabled, themeId, onChange, value, maxDate }: VisitDatePickerProps) {

  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  // 상단 「yyyy년 M월」을 누르면 라이브러리 기본 월·연 선택 화면(showMonthYearPicker)으로 전환
  const [isMonthView, setIsMonthView] = useState(false);
  const [review, setReview] = useRecoilState(reviewStateFamily(themeId));

  const handleChange = (date: Date | null) => {
    if (!date) return;
    // 월·연 선택 화면에서 고른 달은 확정하지 않고 그 달의 날짜 화면으로 돌아감
    if (isMonthView) {
      setIsMonthView(false);
      return;
    }
    const formatted = format(date, 'yyyy-MM-dd'); 
    if (themeId != null) {
      setReview((prev) => ({
        ...prev,
        playedAt: formatted,
      }));
    }

    if (onChange) {
      onChange(date);
    }

    handleClose();
  };

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      setIsMonthView(false);
    }, 200);
  };

  const handleToggle = () => {
    if (isOpen) {
      handleClose();
    } else {
      setIsOpen(true);
    }
  };

  // 달력이 열려 있으면 ESC는 달력만 닫음. 일정 모달의 ESC 닫기(document)보다 먼저 받아 전파를 막음 (#512)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      handleClose();
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen]);

  const selectedDate = value
    ? toSafeDate(value)   // 일정관리에서 넘겨준 날짜(dayjs/Date/string 대응)
    : review.playedAt
      ? toSafeDate(review.playedAt)   // 후기용
      : null;

  return (
    <StyledDatePickerWrapper>
      <StyledDatePicker
        open={isOpen}
        onClickOutside={handleClose}
        disabled={disabled}
        calendarClassName={isClosing ? "fade-out" : "fade-in"}
        // 월·연 선택 화면에서는 선택값을 비워, 이미 선택된 달을 눌러도 onChange가 호출되게 함
        selected={isMonthView ? null : selectedDate}
        onChange={handleChange}
        maxDate={maxDate}
        showMonthYearPicker={isMonthView}
        // 월을 골라도 닫히지 않고 고른 달(preSelection)을 유지
        shouldCloseOnSelect={!isMonthView}
        // 기본 absolute는 후기 모달 Scroll(overflow-y: auto, overflow-x: hidden) 안에서 잘림 → 화면 기준 fixed로 배치
        popperProps={{ strategy: 'fixed' }}
        // 일정 모달의 반쪽 칸에서 열면 칸 가운데에 맞춘 달력이 화면 왼쪽으로 나감 → 화면 안으로 밀어 넣음 (#481)
        popperModifiers={[{
          name: 'keepInViewport',
          fn: ({ x, rects }) => ({
            x: Math.max(8, Math.min(x, document.documentElement.clientWidth - rects.floating.width - 8)),
          }),
        }]}
        locale={ko}
        dateFormat="yyyy.MM.dd"
        renderCustomHeader={({ date, decreaseMonth, increaseMonth, decreaseYear, increaseYear }) => (
          <CalendarHeader>
            <LeftArrowBtn {...pressable} aria-label="이전" onClick={isMonthView ? decreaseYear : decreaseMonth}>◀</LeftArrowBtn>
            <MonthText type="button" onClick={() => setIsMonthView((prev) => !prev)}>
              {date.getFullYear()}년{isMonthView ? '' : ` ${date.getMonth() + 1}월`}
            </MonthText>
            <RightArrowBtn {...pressable} aria-label="다음" onClick={isMonthView ? increaseYear : increaseMonth}>▶</RightArrowBtn>
          </CalendarHeader>
        )}
        customInput={<CustomDateInput onToggle={handleToggle} />}
        wrapperClassName="date-picker-wrapper"
      />
    </StyledDatePickerWrapper>
  );
}

const StyledDatePickerWrapper = styled.div`
  .react-datepicker-wrapper,
  .react-datepicker__input-container,
  .react-datepicker__input-container input {
    width: 100%;
  }

  .fade-in {
    animation: fadeIn 0.2s ease-in-out forwards;
  }

  .fade-out {
    animation: fadeOut 0.2s ease-in-out forwards;
  }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(-10px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes fadeOut {
    from { opacity: 1; transform: translateY(0); }
    to { opacity: 0; transform: translateY(-10px); }
  }
`;

const StyledDatePicker: React.ComponentType<SingleDatePickerProps> = styled(DatePicker)``;

const DateBox = styled.button<DisabledProps>`
  width: 100%;
  height: 2.5em;
  display: flex;
  padding: 0.625em 0.875em;
  justify-content: space-between;
  align-items: center;
  border-radius: 0.3125em;
  border: 1px solid var(--RIU_Monochrome-60, #C4C6D1);
  background: var(--RIU_Monochrome-10, #F9F9FB);
  box-sizing: border-box;
  cursor: ${({ $disabled }) => $disabled ? 'default' : 'pointer'};
  pointer-events: ${({ $disabled }) => $disabled ? 'none' : 'auto'};
  appearance: none;
  -webkit-appearance: none;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    width: 100%;
    height: 1.875em;
  }
`;

const Wrap = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.3125em;
`;

const DateIcon = styled.img`
  width: 0.9375em;
  height: 0.9375em;
`;

const DateBoxText = styled.div<DisabledProps>`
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

const DropDownIcon = styled(DropDown)`
  width: 0.9375em;
  height: 0.9375em;
  
  path {
    fill: var(--RIU_Monochrome-60, #C4C6D1);
  }
`;

const CalendarHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.625em;
  background: #d0d8ff;
`;

const LeftArrowBtn = styled(LeftArrow)`
  display: flex;
  width: 0.9375em;
  height: 0.9375em;
  justify-content: center;
  align-items: center;
  cursor: pointer;
`;

const RightArrowBtn = styled(RightArrow)`
  display: flex;
  width: 0.9375em;
  height: 0.9375em;
  justify-content: center;
  align-items: center;
  cursor: pointer;
`;

const MonthText = styled.button`
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
  color: var(--RIU_Monochrome-500, #515467);
  font-family: Pretendard-Bold;
  font-size: 0.875em;
`;
