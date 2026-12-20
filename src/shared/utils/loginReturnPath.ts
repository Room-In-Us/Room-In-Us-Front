// 로그인 안내에서 /login으로 갈 때 보던 경로를 저장했다가, 로그인 뒤 그 경로로 돌려보낸다 (#462)
// 소셜 로그인은 사이트 밖으로 나갔다 오므로 라우터 state 대신 sessionStorage를 쓴다
const KEY = 'loginReturnPath';

// 같은 사이트 경로만 받는다. //evil.com, /\evil.com 같은 외부 주소와 로그인·가입 경로는 버림
export function toInternalPath(path: unknown, origin: string = window.location.origin): string | null {
  if (typeof path !== 'string' || !path.startsWith('/')) return null;
  try {
    const url = new URL(path, origin);
    if (url.origin !== origin || /^\/(login|signup|auth)(\/|$)/.test(url.pathname)) return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}

export function rememberLoginReturnPath(): void {
  try {
    const path = toInternalPath(window.location.pathname + window.location.search);
    if (path) sessionStorage.setItem(KEY, path);
    else sessionStorage.removeItem(KEY);
  } catch {
    // sessionStorage를 못 쓰면 로그인 뒤 홈으로 간다
  }
}

// 한 번 쓰면 지운다. 없거나 내부 경로가 아니면 홈
export function takeLoginReturnPath(): string {
  try {
    const path = toInternalPath(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
    return path ?? '/';
  } catch {
    return '/';
  }
}

// 헤더 「로그인」·로그아웃 때는 예전에 그만둔 복귀 경로를 버린다 (#539)
export function clearLoginReturnPath(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // sessionStorage를 못 쓰면 저장된 경로도 없다
  }
}
