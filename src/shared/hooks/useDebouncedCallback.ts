import { useCallback, useEffect, useRef } from 'react';

export default function useDebouncedCallback(callback: () => void, delay = 300) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const debouncedCallback = useCallback(() => {
    cancel();
    timer.current = setTimeout(() => {
      timer.current = null;
      callback();
    }, delay);
  }, [callback, cancel, delay]);

  useEffect(() => cancel, [cancel, debouncedCallback]);

  return { debouncedCallback, cancel };
}
