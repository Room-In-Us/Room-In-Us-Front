import { atom } from 'recoil';
import type { RegionId, SeoulZoneStoreResponse, StoreId, StoreSortOption, ZoneId, ZoneStoreResponse } from '../api/types';
import type { ThemeSortOption } from '../../../shared/types/theme';

export interface LocationMapCenter {
  lat: number;
  lng: number;
}

// 서울 매장의 공통 정보와 수도권 매장에만 있는 역 정보를 함께 표시한다.
export type LocationStoreDisplay = SeoulZoneStoreResponse &
  Partial<Pick<ZoneStoreResponse, 'stationId' | 'stationName' | 'stationLineList'>>;

// 선택된 지역 ID (서울: 1, 경기: 2)
export const selectedLocationRegionId = atom<RegionId | null>({
  key: 'selectedLocationRegionId',
  default: null,
});

// 역 상태
export const stationCardVisible = atom<boolean>({
  key: 'stationCardVisible',
  default: false,
});

// 매장 상태
export const storeCardVisible = atom<boolean>({
  key: 'storeCardVisible',
  default: false,
});

// 역 ID
export const zoneId = atom<ZoneId | null>({
  key: 'zoneId',
  default: null,
});

// 매장 목록 페이지 넘버
export const storePageNumber = atom<number>({
  key: 'storePageNumber',
  default: 1,
});

// 매장 목록 정렬 (매장에 들어갔다 돌아와도 페이지와 함께 유지)
export const storeSortOption = atom<StoreSortOption>({
  key: 'storeSortOption',
  default: 'RECOMMEND',
});

// 매장 테마 목록의 인원·정렬 (테마 상세에서 뒤로 와도 유지, 장르·숙련도 #316과 같은 방식)
export const storeThemeHeadCount = atom<number>({
  key: 'storeThemeHeadCount',
  default: 2,
});

export const storeThemeSort = atom<ThemeSortOption>({
  key: 'storeThemeSort',
  default: 'HIGH_SATISFACTION_LEVEL',
});

// 매장 ID
export const locationStoreId = atom<StoreId | null>({
  key: 'locationStoreId',
  default: null,
});

// 지역 ID
export const locationRegionId = atom<RegionId>({
  key: 'locationRegionId',
  default: 1,
});

// 구역 이름
export const zoneName = atom<string | null>({
  key: 'zoneName',
  default: null,
});

// 구역별 매장 개수
export const storeCount = atom<number | null>({
  key: 'storeCount',
  default: null,
});

// 구역별 테마 개수
export const themeCount = atom<number | null>({
  key: 'themeCount',
  default: null,
});

// 매장 정보 리스트
export const storeInfoList = atom<LocationStoreDisplay[]>({
  key: 'storeInfoList',
  default: [],
});

// 역 중앙 좌표
export const centerLatAndLng = atom<LocationMapCenter>({
  key: 'centerLatAndLng',
  default: {
    lat: 37.5642135,
    lng: 127.0016985,
  },
});

// 줌 레벨
export const zoomLevel = atom<number>({
  key: 'zoomLevel',
  default: 12,
});

// 구역을 고를 때 맞춘 지도 화면. 같은 구역을 다시 고르면 이 화면으로 되돌린다 (#602)
export const zoneMapView = atom<(LocationMapCenter & { zoneId: ZoneId; regionId: RegionId | null; zoom: number }) | null>({
  key: 'zoneMapView',
  default: null,
});
