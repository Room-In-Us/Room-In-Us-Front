import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { UNSAFE_NavigationContext } from 'react-router-dom';

// 저장하지 않은 변경이 있을 때만 나가기를 확인한다 (#551).
// - 닫기 X·ESC 같은 화면 안 닫기: request(닫기 동작)로 요청한다.
// - 앱 안 이동(링크·메뉴·navigate): BrowserRouter라 useBlocker를 못 써서 navigator를 잠시 감싼다.
// - 브라우저 뒤로 가기: 같은 주소의 기록을 한 칸 더 쌓아 두었다가, 그 칸에서 뒤로 오면 확인한다.
// - 새로고침·탭 닫기: beforeunload(브라우저 기본 창)
export default function useUnsavedChangesGuard(dirty: boolean) {
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const pending = useRef<(() => void) | null>(null);
  // 저장 직후처럼 이미 나가기로 한 뒤에는 다시 묻지 않는다.
  const bypass = useRef(false);
  // 쌓아 둔 기록 칸의 주소. 쌓지 않았으면 null
  const armedHref = useRef<string | null>(null);
  const atSentinel = useRef(false);

  const currentHref = () => window.location.pathname + window.location.search;

  // 쌓아 둔 기록 칸을 걷어 낸다. 걷어 낸 뒤(popstate)에 이어서 이동해야 기록이 꼬이지 않는다.
  const removeSentinel = useCallback(() => new Promise<void>((resolve) => {
    if (armedHref.current === null || !atSentinel.current) {
      armedHref.current = null;
      resolve();
      return;
    }
    armedHref.current = null;
    atSentinel.current = false;
    const done = () => { window.removeEventListener('popstate', done); resolve(); };
    window.addEventListener('popstate', done);
    window.history.back();
    setTimeout(done, 500);
  }), []);

  const request = useCallback((action: () => void) => {
    if (!dirtyRef.current || bypass.current) {
      action();
      return;
    }
    pending.current = action;
    setConfirmOpen(true);
  }, []);

  // 「계속 작성」
  const stay = useCallback(() => {
    pending.current = null;
    setConfirmOpen(false);
    // 뒤로 가기로 쌓아 둔 칸을 벗어났다면 다시 쌓는다.
    if (armedHref.current !== null && !atSentinel.current) {
      window.history.pushState(window.history.state, '', window.location.href);
      atSentinel.current = true;
    }
  }, []);

  // 「나가기」
  const leave = useCallback(() => {
    const action = pending.current;
    pending.current = null;
    setConfirmOpen(false);
    action?.();
  }, []);

  // 저장에 성공해 곧 이동할 때: 확인 없이 나갈 수 있게 풀고, 쌓아 둔 기록 칸도 걷어 낸다.
  const release = useCallback(() => {
    bypass.current = true;
    return removeSentinel();
  }, [removeSentinel]);

  useEffect(() => {
    if (!dirty) return;
    bypass.current = false;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    // 앱 안 이동
    const { push, replace, go } = navigator;
    const guarded = <Args extends unknown[]>(original: (...args: Args) => void) => (...args: Args) => {
      request(() => {
        bypass.current = true;
        void removeSentinel().then(() => original.apply(navigator, args));
      });
    };
    navigator.push = guarded(push);
    navigator.replace = guarded(replace);
    navigator.go = guarded(go);

    // 브라우저 뒤로 가기
    window.history.pushState(window.history.state, '', window.location.href);
    armedHref.current = currentHref();
    atSentinel.current = true;
    const handlePopState = () => {
      if (armedHref.current === null) return;
      if (currentHref() !== armedHref.current) {
        // 다른 주소로 건너뛰었으면 라우터에 맡긴다.
        armedHref.current = null;
        atSentinel.current = false;
        return;
      }
      if (atSentinel.current) {
        // 쌓아 둔 칸에서 한 칸 뒤로 옴 = 뒤로 가기
        atSentinel.current = false;
        pending.current = () => {
          bypass.current = true;
          armedHref.current = null;
          // 주소로 바로 들어와 앱 안 이전 화면이 없으면 뒤로 가도 그대로라 마이페이지로 보낸다 (#559)
          if ((window.history.state?.idx ?? 0) === 0) navigator.replace('/mypage');
          else window.history.back();
        };
        setConfirmOpen(true);
      } else {
        // 앞으로 가기로 쌓아 둔 칸에 되돌아옴
        atSentinel.current = true;
        pending.current = null;
        setConfirmOpen(false);
      }
    };
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
      navigator.push = push;
      navigator.replace = replace;
      navigator.go = go;
      // 이동 없이 닫히거나 저장된 경우에만 남은 기록 칸을 걷어 낸다(이동 중이면 이미 걷혀 있다).
      void removeSentinel();
      pending.current = null;
      setConfirmOpen(false);
    };
  }, [dirty, navigator, request, removeSentinel]);

  // 확인창이 열려 있을 때 ESC는 확인창만 닫는다(뒤의 모달 ESC로 새지 않게 먼저 받아 막음).
  useEffect(() => {
    if (!confirmOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopImmediatePropagation();
      event.preventDefault();
      stay();
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [confirmOpen, stay]);

  return { confirmOpen, request, stay, leave, release };
}
