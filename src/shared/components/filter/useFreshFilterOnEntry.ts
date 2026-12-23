import { useLayoutEffect, useState } from 'react';
import { useNavigationType } from 'react-router-dom';
import { useRecoilCallback } from 'recoil';
import type { createThemeListFilterAtoms } from './filterAtoms';

// 메뉴·메인 버튼으로 새로 들어오면(PUSH·REPLACE) 필터를 기본값으로, 테마 상세에서 뒤로 오면(POP) 그대로 둔다 (#623, #316).
// 초기화가 끝나기 전에는 목록을 그리지 않아 예전 조건으로 조회하지 않게 한다.
export default function useFreshFilterOnEntry(filters: ReturnType<typeof createThemeListFilterAtoms>) {
  const navigationType = useNavigationType();
  const [ready, setReady] = useState(navigationType === 'POP');
  const resetFilters = useRecoilCallback(({ reset }) => () => Object.values(filters).forEach(reset), [filters]);

  useLayoutEffect(() => {
    if (ready) return;
    resetFilters();
    setReady(true);
  }, [ready, resetFilters]);

  return ready;
}
