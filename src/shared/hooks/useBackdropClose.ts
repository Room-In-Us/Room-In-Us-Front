import { useRef } from 'react';
import type { MouseEvent } from 'react';

// 배경에서 누르고 배경에서 뗐을 때만 닫음. 모달 안에서 드래그하다 밖에서 떼도 안 닫히게 (#512)
export default function useBackdropClose(onClose: () => void) {
  const pressedOnBackdrop = useRef(false);
  return {
    onMouseDown: (e: MouseEvent<HTMLElement>) => { pressedOnBackdrop.current = e.target === e.currentTarget; },
    onClick: (e: MouseEvent<HTMLElement>) => {
      if (pressedOnBackdrop.current && e.target === e.currentTarget) onClose();
      pressedOnBackdrop.current = false;
    },
  };
}
