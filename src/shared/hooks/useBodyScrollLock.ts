import { useEffect } from 'react';

// 모달·메뉴가 열린 동안 뒤 화면이 스크롤되지 않게 잠금 (#501)
export default function useBodyScrollLock(locked = true): void {
  useEffect(() => {
    if (!locked) return;
    const previous = document.body.style.overflowY;
    document.body.style.overflowY = 'hidden';
    return () => { document.body.style.overflowY = previous; };
  }, [locked]);
}
