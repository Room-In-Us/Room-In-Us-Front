import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// 기록(location.key)마다 보던 위치. 새로고침하면 비워지고, 그때는 예전처럼 맨 위에서 시작한다.
const positions = new Map<string, number>();
// 목록은 돌아온 뒤에 다시 불러오므로, 화면이 충분히 길어질 때까지 이 시간만 기다린다.
const RESTORE_WAIT_MS = 3000;

export default function ScrollToTop(): null {
  const { pathname, key } = useLocation();
  const navigationType = useNavigationType();
  const previousPathname = useRef<string | null>(null);
  const currentKey = useRef(key);
  const restoring = useRef(false);

  useEffect(() => {
    const remember = () => {
      if (!restoring.current) positions.set(currentKey.current, window.scrollY);
    };
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, []);

  // 화면이 바뀐 직후의 스크롤 이벤트가 엉뚱한 기록에 적히지 않게, 그리기 전에 처리한다.
  useLayoutEffect(() => {
    const samePathname = previousPathname.current === pathname;
    previousPathname.current = pathname;
    currentKey.current = key;

    // 새 화면으로 이동(PUSH·REPLACE)하면 맨 위, 뒤로·앞으로 가기(POP)면 보던 위치로.
    const saved = navigationType === 'POP' ? positions.get(key) : undefined;
    if (saved === undefined) {
      // 같은 주소라도 새로 이동(PUSH)하면 맨 위로. 모바일 메뉴에서 다시 검색할 때 등 (#653)
      // 같은 주소 REPLACE(탭 state 정리 등)는 보던 위치 그대로 둔다.
      if (!samePathname || navigationType === 'PUSH') window.scrollTo(0, 0);
      return;
    }

    // 기다리는 동안 사용자가 직접 움직이면 끼어들지 않는다.
    const userEvents = ['wheel', 'touchstart', 'keydown'] as const;
    let frame = 0;
    const deadline = Date.now() + RESTORE_WAIT_MS;
    const stop = () => {
      restoring.current = false;
      cancelAnimationFrame(frame);
      userEvents.forEach((name) => window.removeEventListener(name, stop));
    };
    const restore = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll >= saved) {
        window.scrollTo(0, saved);
        stop();
      } else if (Date.now() > deadline) {
        // 목록이 짧아져서 그 위치가 없으면 그대로 둔다.
        stop();
      } else {
        frame = requestAnimationFrame(restore);
      }
    };
    userEvents.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    restoring.current = true;
    restore();

    return stop;
  }, [key, pathname, navigationType]);

  return null;
}
