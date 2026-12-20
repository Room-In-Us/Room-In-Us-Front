import { atom } from 'recoil';
import { createThemeListFilterAtoms } from '../../../shared/components/filter/filterAtoms';
import type { ThemeProficiency } from '../../../shared/types/theme';

export const activeLevelState = atom<ThemeProficiency>({
  key: 'activeLevelState',
  default: 'BEGINNER',
});

// 메인 「숙련도 기반 추천」 탭. 테마 상세에서 뒤로 오면(POP) 고른 탭을 이어서 보여 준다 (#523)
export const mainActiveLevelState = atom<ThemeProficiency>({
  key: 'mainActiveLevelState',
  default: 'BEGINNER',
});

export const levelFilterState = createThemeListFilterAtoms('level');
