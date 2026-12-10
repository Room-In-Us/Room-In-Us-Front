import { atom } from 'recoil';
import type { RegionId, ZoneId } from '../../../features/location/api/types';
import type { ThemeSortOption } from '../../types/theme';
import type { FilterZone } from './filterTypes';

// 테마 상세에서 뒤로 와도 목록의 필터·페이지가 유지되도록 화면별로 Recoil에 보관한다.
export const createThemeListFilterAtoms = (prefix: string) => ({
  headCount: atom<number>({ key: `${prefix}HeadCount`, default: 2 }),
  selectedSort: atom<ThemeSortOption>({ key: `${prefix}SelectedSort`, default: 'HIGH_SATISFACTION_LEVEL' }),
  currentPage: atom<number>({ key: `${prefix}CurrentPage`, default: 1 }),
  selectedRegion: atom<string>({ key: `${prefix}SelectedRegion`, default: '지역 전체' }),
  activeRegionId: atom<RegionId>({ key: `${prefix}ActiveRegionId`, default: 1 }),
  zones: atom<FilterZone[]>({ key: `${prefix}Zones`, default: [] }),
  selectedZones: atom<string[]>({ key: `${prefix}SelectedZones`, default: [] }),
  isAllZoneSelected: atom<boolean>({ key: `${prefix}IsAllZoneSelected`, default: false }),
  regionId: atom<RegionId | null>({ key: `${prefix}RegionId`, default: null }),
  zoneIdList: atom<ZoneId[] | null>({ key: `${prefix}ZoneIdList`, default: null }),
});
