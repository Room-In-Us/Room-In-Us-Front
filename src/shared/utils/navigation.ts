import type { NavigateFunction } from 'react-router-dom';

export function hasAppBackHistory() {
  // BrowserRouter는 새로 진입한 기록을 0으로 초기화하고 내부 이동 기록을 추가할 때 증가시킨다.
  const index: unknown = window.history.state?.idx;
  return typeof index === 'number' && index > 0;
}

export function navigateBackWithinApp(navigate: NavigateFunction, fallback = '/') {
  if (hasAppBackHistory()) {
    navigate(-1);
    return;
  }

  navigate(fallback, { replace: true });
}
