import { atom } from 'recoil';
import { createThemeListFilterAtoms } from '../../../shared/components/filter/filterAtoms';
import type { ThemeGenre } from '../../../shared/types/theme';

export const activeGenreState = atom<ThemeGenre>({
  key: 'activeGenreState',
  default: 'SENTIMENTAL',
});

export const genreFilterState = createThemeListFilterAtoms('genre');
