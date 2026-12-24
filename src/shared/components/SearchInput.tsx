import PropTypes from "prop-types";
import styled from 'styled-components';
import { useRef, useState } from 'react';
import type { ChangeEvent, Dispatch, FormEvent, KeyboardEvent, MouseEvent, SetStateAction } from 'react';
import SearchIcon from '../assets/icons/common/searchIcon.svg?react';
import CancelIcon from '../assets/icons/common/cancelIcon.svg?react';
import { pressable } from '../utils/pressable';

type SearchInputProps = {
  type: string;
  keyword: string;
  setKeyword: Dispatch<SetStateAction<string>>;
  onSearch: (keyword: string) => void;
};

type ExpandedProps = { $expanded: boolean };

function SearchInput({ type, keyword, setKeyword, onSearch }: SearchInputProps) {

  const [expanded, setExpanded] = useState(type !== 'header');

  // 키패드 「이동」·Enter로 검색 (#659). 한글 조합 중 Enter는 맥 크롬에서 두 번 오고, 안드로이드 키패드는
  // 조합 중 229로 와서 form 제출로만 잡힌다. 같은 검색어가 짧은 사이 두 번 오면 한 번만 검색한다.
  const lastKeySubmit = useRef({ value: '', at: 0 });
  const submitByKey = (input: HTMLInputElement) => {
    const { value } = input;
    // 검색하면 포커스를 풀어 모바일 키패드를 내린다
    input.blur?.();
    const now = Date.now();
    if (lastKeySubmit.current.value === value && now - lastKeySubmit.current.at < 500) return;
    lastKeySubmit.current = { value, at: now };
    onSearch(value);
  };

  // 검색 버튼 클릭
  const handleSearchClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!expanded) {
      setExpanded(true);
    } else {
      onSearch(keyword); 
    }
  };

  return (
    <InputWrapper
      as="form"
      role="search"
      action="."
      onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const input = e.currentTarget.querySelector('input');
        if (input) submitByKey(input);
      }}
      $expanded={expanded}
      $isHeader={type === 'header'}
      onClick={() => setExpanded(true)}
    >
      <SearchButton type="button" aria-label="검색" onClick={handleSearchClick}>
        <StyledSearchIcon aria-hidden="true" focusable="false" />
      </SearchButton>
      <InputBox $expanded={expanded}>
      <StyledInput
        value={keyword}
        onChange={(e: ChangeEvent<HTMLInputElement>) => setKeyword(e.target.value)}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
          if (e.key !== 'Enter') return;
          // 조합 중 Enter는 글자 확정을 막지 않도록 기본 동작을 두고 검색만 한다.
          if (!e.nativeEvent.isComposing && e.keyCode !== 229) e.preventDefault();
          submitByKey(e.target as HTMLInputElement);
        }}
        $expanded={expanded}
        type="text"
        enterKeyHint="search"
        placeholder='오늘 예약하고 싶은 테마는?'
      />
      </InputBox>
      {type === 'header' && (
        <StyledCancelIcon {...pressable} aria-label="검색어 지우기"
          $expanded={expanded}
          onClick={(event) => {
            event.stopPropagation();
            setKeyword('');
            setExpanded(false);
          }}
        />
      )}
    </InputWrapper>
  );
}

// PropTypes 정의 추가
SearchInput.propTypes = {
  type: PropTypes.string.isRequired,
  keyword: PropTypes.string.isRequired,
  setKeyword: PropTypes.func.isRequired,
  onSearch: PropTypes.func.isRequired,
};

export default SearchInput;

// CSS
const InputWrapper = styled.div<ExpandedProps & { $isHeader: boolean }>`
  border-radius: 30px;
  padding: 0 0.703125rem;
  box-sizing: border-box;
  width: ${({ $expanded }) => ($expanded ? 'min(21.875rem, 100%)' : '2.8125rem')};
  max-width: 100%;
  height: 2.8125rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #F9F9FB;
  transition: width 0.3s ease-in-out;

  ${({ $expanded }) =>
    !$expanded &&
    `
    &:hover, &:hover input {
      cursor: pointer;
      background: linear-gradient(282deg, #5B6ACC 0%, #718FF2 100%);
    }
    &:hover svg {
      fill: #F9F9FB;
    }
  `}
`;

const SearchButton = styled.button`
  border: 0;
  padding: 0;
  display: flex;
  flex-shrink: 0;
  background: none;
  font: inherit;
  cursor: pointer;
`;

const StyledSearchIcon = styled(SearchIcon)<{ $expanded?: boolean }>`
  width: 1.40625rem;
  flex-shrink: 0; /* 아이콘 크기 줄어드는 것 방지 */
  transition: opacity 0.2s ease-in-out;
  opacity: ${({ $expanded }) => ($expanded ? '0' : '1')}; /* input 나타날 때 아이콘 사라짐 */
  cursor: pointer;
`;

// 데스크톱에선 없는 것처럼(display: contents) 두고, 모바일에서만 줄여 보이는 입력칸을 감싼다 (#661)
const InputBox = styled.span<ExpandedProps>`
  display: contents;

  @media (max-width: 768px) {
    display: flex;
    align-items: center;
    flex: ${({ $expanded }) => ($expanded ? '1 1 0' : '0 0 0')};
    min-width: 0;
    margin: 0 0.4375rem;
    overflow: hidden;
  }
`;

const StyledInput = styled.input<ExpandedProps>`
  border: none;
  margin: 0 0.4375rem;
  outline: none;
  width: ${({ $expanded }) => ($expanded ? '100%' : '0')}; /* 초기 width 0으로 설정 */
  min-width: 0;
  flex-grow: 1;
  background-color: #F9F9FB;
  font-family: 'Pretendard-Medium';
  font-size: 0.75rem;
  opacity: ${({ $expanded }) => ($expanded ? '1' : '0')}; /* 자연스럽게 나타나고 사라지도록 */
  visibility: ${({ $expanded }) => ($expanded ? 'visible' : 'hidden')};
  transition: width 0.3s ease-in-out, opacity 0.2s ease-in-out, visibility 0.2s ease-in-out;
  
  &::placeholder {
    color: #818496;
  }

  @media (max-width: 768px) {
    font-size: 16px; /* 16px보다 작으면 아이폰 사파리가 입력칸을 누를 때 화면을 확대한다 (#503) */
    /* 글자는 16px로 두고 화면에서만 0.75배로 줄여 입력 12px·안내 9px로 보이게 한다 (#661) */
    flex: none;
    margin: 0;
    width: ${({ $expanded }) => ($expanded ? 'calc(100% / 0.75)' : '0')};
    transform: scale(0.75);
    transform-origin: left center;
    &::placeholder {
      font-size: 0.75rem;
    }
  }
`;

const StyledCancelIcon = styled(CancelIcon)<ExpandedProps>`
  width: 0.625rem;
  flex-shrink: 0;
  cursor: pointer;
  opacity: ${({ $expanded }) => ($expanded ? '1' : '0')};
  visibility: ${({ $expanded }) => ($expanded ? 'visible' : 'hidden')};
  transition: opacity 0.2s ease-in-out, visibility 0.2s ease-in-out;
`;
