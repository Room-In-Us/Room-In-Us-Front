const RELOADED_AT_KEY = 'chunkReloadAt';
const RETRY_WINDOW_MS = 10_000;

// 배포로 옛 페이지 JS 파일이 없어지면 열려 있던 탭에서 페이지를 못 받는다. 한 번만 새로고침해 새 파일을 받는다 (#530)
// 10초 안에 또 실패하면 새로고침을 반복하지 않고 오류를 넘겨 안내 창을 띄운다
export function reloadOnChunkError<T>(load: Promise<T>): Promise<T> {
  return load.catch((error: unknown) => {
    try {
      if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT_KEY)) < RETRY_WINDOW_MS) throw error;
      sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()));
    } catch {
      throw error; // sessionStorage를 못 쓰면 무한 새로고침을 막을 수 없어서 새로고침하지 않는다
    }
    window.location.reload();
    return new Promise<T>(() => {});
  });
}
