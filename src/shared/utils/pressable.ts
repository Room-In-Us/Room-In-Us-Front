import type { KeyboardEvent } from 'react';

// div·p·svg로 만든 버튼을 키보드로도 누를 수 있게 하는 공통 속성: Tab으로 이동, Enter·Space로 클릭.
// 모양을 그대로 두려고 button으로 바꾸지 않고 `<Tag {...pressable} onClick={...}>`처럼 펼쳐 쓴다. 포커스 표시는 index.css.
export const pressable = {
  role: 'button',
  tabIndex: 0,
  onKeyDown: (e: KeyboardEvent<Element>) => {
    // 안쪽 버튼에서 올라온 키 입력은 그 버튼이 처리
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); // Space로 화면이 스크롤되지 않게
    e.currentTarget.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  },
} as const;
