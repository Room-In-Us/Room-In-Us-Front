import type { ThemeSortOption } from '../../../shared/types/theme';

export type ZoneIdListInput = number | number[] | null | undefined;

export interface GenreThemeListQuery {
  genreList: string; // 쉼표로 이은 장르 목록 (#669)
  headcount: number;
  page: number;
  size: number;
  sortOption?: ThemeSortOption;
  keyword?: string;
  regionId?: number;
  zoneIdList?: string;
}
