import { atom } from 'recoil';
import { createThemeListFilterAtoms } from '../../../shared/components/filter/filterAtoms';
import type { ThemeGenre } from '../../../shared/types/theme';

export const activeGenreState = atom<ThemeGenre>({
  key: 'activeGenreState',
  default: 'SENTIMENTAL',
});

// 메인 「장르 기반 추천」 탭. 테마 상세에서 뒤로 오면(POP) 고른 탭을 이어서 보여 준다 (#523)
export const mainActiveGenreState = atom<ThemeGenre>({
  key: 'mainActiveGenreState',
  default: 'SENTIMENTAL',
});

export const genreFilterState = createThemeListFilterAtoms('genre');
