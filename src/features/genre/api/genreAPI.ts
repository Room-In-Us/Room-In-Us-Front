import { api } from '../../../app/API';
import type { PageResponse } from '../../../shared/types/api';
import type { ThemeGenre, ThemeResponse, ThemeSortOption } from '../../../shared/types/theme';
import type { GenreThemeListQuery, ZoneIdListInput } from './types';

// 장르 기반 방탈출 카페 테마 목록 조회
export const getGenreListAPI = async (
  genre: ThemeGenre,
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
      genre, // 장르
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

// 메인 장르 탭용: 「공포/스릴러」는 두 장르를 모두 불러 합친다 (#561)
// 백엔드는 단일 장르만 걸러 주므로 둘을 합쳐 themeId로 중복을 없애고, 서버 기본 정렬과 같게 별점 높은 순(없으면 뒤, 같으면 이름순)으로 다시 줄 세운다 (#648).
// 각 목록이 이미 별점순이라 장르별 상위 size개만 합쳐도 전체 상위 size개는 정확함.
// ponytail: 1페이지(size개)만 합침. 페이지네이션이 필요해지면 서버가 장르 복수 조회를 지원해야 정확함.
export const getMainGenreListAPI = async (
  genre: ThemeGenre,
  headcount: number,
  size: number
): Promise<Pick<PageResponse<ThemeResponse>, 'contents'>> => {
  if (genre !== 'HORROR') return getGenreListAPI(genre, headcount, 1, size);
  const [horror, thriller] = await Promise.all([
    getGenreListAPI('HORROR', headcount, 1, size),
    getGenreListAPI('THRILLER', headcount, 1, size),
  ]);
  const merged = new Map<number, ThemeResponse>();
  [...horror.contents, ...thriller.contents].forEach((theme) => {
    if (!merged.has(theme.themeId)) merged.set(theme.themeId, theme);
  });
  const sorted = [...merged.values()].sort(
    (a, b) => (b.satisfactionLevel ?? -1) - (a.satisfactionLevel ?? -1) || a.themeName.localeCompare(b.themeName)
  );
  return { contents: sorted.slice(0, size) };
};
