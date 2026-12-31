import { api } from '../../../app/API';
import type { PageResponse } from '../../../shared/types/api';
import type { ThemeGenre, ThemeResponse, ThemeSortOption } from '../../../shared/types/theme';
import type { GenreThemeListQuery, ZoneIdListInput } from './types';

// 장르 기반 방탈출 카페 테마 목록 조회
export const getGenreListAPI = async (
  genre: ThemeGenre | ThemeGenre[],
  headcount: number,
  page: number,
  size: number,
  sortOption?: ThemeSortOption,
  keyword?: string,
  regionId?: number | null,
  zoneIdList?: ZoneIdListInput
): Promise<PageResponse<ThemeResponse>> => {
  try {
    const params: GenreThemeListQuery = {
      genreList: [genre].flat().join(','), // 장르 목록 (서버가 복수 장르 조회로 바뀜, #669)
      headcount, // 가격 기준 인원
      page, // 페이지 번호
      size, // 페이지별 테마 개수
    };

    if (sortOption) params.sortOption = sortOption;
    if (keyword) params.keyword = keyword;
    if (regionId) params.regionId = regionId;

    if (Array.isArray(zoneIdList)) {
      params.zoneIdList = zoneIdList.join(',');
    } else if (typeof zoneIdList === 'number') {
      params.zoneIdList = zoneIdList.toString();
    }

    const response = await api.get<PageResponse<ThemeResponse>>(`themes/genre`, { params });
    return response.data;
  } catch (error) {
    console.error('장르 기반 방탈출 카페 테마 목록 조회 api 요청 실패:', error);
    throw error;
  }
};

// 메인 장르 탭용: 「공포/스릴러」는 공포·스릴러를 한 번에 불러 서버 별점순 그대로 쓴다 (#561, #669)
export const getMainGenreListAPI = (
  genre: ThemeGenre,
  headcount: number,
  size: number
): Promise<Pick<PageResponse<ThemeResponse>, 'contents'>> =>
  getGenreListAPI(genre === 'HORROR' ? ['HORROR', 'THRILLER'] : genre, headcount, 1, size);
