import { atom } from 'recoil';
import { createThemeListFilterAtoms } from '../../../shared/components/filter/filterAtoms';
import type { ThemeProficiency } from '../../../shared/types/theme';

export const activeLevelState = atom<ThemeProficiency>({
  key: 'activeLevelState',
  default: 'BEGINNER',
});

export const levelFilterState = createThemeListFilterAtoms('level');
