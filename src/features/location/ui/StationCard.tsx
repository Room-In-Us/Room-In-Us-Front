import { useState, useEffect, useRef } from 'react';
import styled from 'styled-components';
import DownArrowIcon from '../../../shared/assets/icons/common/arrow/downArrow.svg?react';
import AwardsIcon from '../../../shared/assets/icons/common/awards.svg?react';
import ArrowIcon from '../../../shared/assets/icons/common/arrow/rightArrow.svg?react';
import RightArrowIcon from '../../../shared/assets/icons/common/arrow/rightArrow.svg?react';
import LeftArrowIcon from '../../../shared/assets/icons/common/arrow/leftArrow.svg?react';
import { useRecoilState } from 'recoil';
import {
  stationCardVisible,
  storeCardVisible,
  zoneId,
  storePageNumber,
  locationStoreId,
  selectedLocationRegionId,
  zoneName,
  storeCount,
  themeCount,
  centerLatAndLng,
  storeInfoList,
  zoomLevel,
  storeSortOption,
  zoneMapView,
} from '../../../features/location/model/locationAtom';
import { getSeoulZonesInfoAPI, getSeoulZoneStoreListAPI, getZoneStoreListAPI } from '../api/locationAPI';
import { stationLineConversion } from '../../../shared/utils/stationLineUtils';
import useDevice from '../../../shared/hooks/useDevice';
import { pressable } from '../../../shared/utils/pressable';
import type { SeoulZoneInfoResponse, StationResponse, StoreId, StoreSortOption } from '../api/types';

function StationCard() {
  // 상태 관리
  const [, setIsStationCardVisible] = useRecoilState(stationCardVisible);
  const [, setIsStoreCardVisible] = useRecoilState(storeCardVisible);
  const [, setZoneInfo] = useState<SeoulZoneInfoResponse | ''>(''); // 구역별 상세정보
  const [stationList, setStationList] = useState<StationResponse[]>([]); // 역 목록 상태
  const [isZoneId] = useRecoilState(zoneId);
  const [currentPage, setCurrentPage] = useRecoilState(storePageNumber);
  const [totalPages, setTotalPages] = useState<number | ''>('');
  const [, setStoreId] = useRecoilState(locationStoreId);
  const [selectedRegionId] = useRecoilState(selectedLocationRegionId); // 지역 아이디 상태
  const [CapitalZoneName] = useRecoilState(zoneName); // 구역 이름 상태
  const [CapitalStoreCount] = useRecoilState(storeCount); // 구역별 매장 개수
  const [CapitalThemeCount] = useRecoilState(themeCount); // 구역별 테마 개수
  const [, setCenterLatAndLng] = useRecoilState(centerLatAndLng); // 구역 중앙 좌표
  const [storeList, setStoreList] = useRecoilState(storeInfoList); // 매장 리스트
  const [, setZoomLevel] = useRecoilState(zoomLevel); // 줌 레벨
  const [, setZoneMapView] = useRecoilState(zoneMapView); // 같은 구역 재선택 때 되돌릴 화면 (#602)
  const [isSortOpen, setIsSortOpen] = useState(false);
  // 매장에 들어갔다 돌아와도 페이지(storePageNumber)와 함께 유지되도록 Recoil에 둔다.
  const [sortStatus, setSortStatus] = useRecoilState(storeSortOption);
  const [stationDisplayZoneName, setStationDisplayZoneName] = useState<string | null>('');

  // 반응형 함수
  const { isMobile } = useDevice();

  // 정렬 메뉴: 바깥 클릭·ESC로 닫기
  const sortRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isSortOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (!sortRef.current?.contains(event.target as Node | null)) setIsSortOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsSortOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isSortOpen]);

  // effect가 목록을 비우기 전 렌더에서도 이전 결과를 표시하지 않는다.
  const hasRequiredIds = isZoneId !== null &&
    ((isZoneId > 0 && isZoneId < 17) || selectedRegionId !== null);

  // 돌아가기 핸들러
  const handleStationSelect = () => {
    setIsStationCardVisible(false);
    setIsStoreCardVisible(false);
  };

  // 매장 선택 핸들러
  const handleStoreSelect = (id: StoreId) => {
    setIsStoreCardVisible(true);
    setIsStationCardVisible(false);
    setStoreId(id);
  };

  // 서울 구역 상세정보 조회
  useEffect(() => {
    if (!(isZoneId !== null && isZoneId > 0 && isZoneId < 17)) {
      setStationList([]);
      setStationDisplayZoneName('');
      return;
    }

    // 응답 전·실패 시 이전 구역 역 칩이 남지 않게 먼저 비움
    setStationList([]);
    let isActive = true;

    const fetchData = async () => {
      try {
        const response = await getSeoulZonesInfoAPI(isZoneId);
        if (!isActive) return;
        setZoneInfo(response);
        setStationList(response.stationList);
        setStationDisplayZoneName(CapitalZoneName);
      } catch (error) {
        console.error('서울 구역 상세정보 데이터를 불러오는 중 오류 발생:', error);
      }
    };
    fetchData();

    return () => {
      isActive = false;
    };
  }, [isZoneId, CapitalZoneName]);

  // 구역이 바뀌면 응답을 기다리지 않고 이전 구역 목록·페이지 수를 비운다.
  useEffect(() => {
    setStoreList([]);
    setTotalPages(0);
  }, [isZoneId, selectedRegionId, setStoreList]);

  // 정렬을 바꾸면 1페이지부터 본다.
  const handleSortSelect = (sort: StoreSortOption) => {
    setSortStatus(sort);
    setCurrentPage(1);
  };

  // 서울 구역 매장 목록 조회
  useEffect(() => {
    let isActive = true;

    const fetchData = async () => {
      if (isZoneId === null) {
        setStoreList([]);
        setTotalPages(0);
        setCurrentPage(1);
        return;
      }

      try {
        if (isZoneId > 0 && isZoneId < 17) {
          const response = await getSeoulZoneStoreListAPI(isZoneId, currentPage, isMobile ? 6 : 10, sortStatus);
          if (!isActive) return;
          setTotalPages(response.storeData.totalPages);
          setCenterLatAndLng({
            // 구역 중앙 좌표
            lat: response.latitudeAvg,
            lng: response.longitudeAvg,
          });
          setStoreList(response.storeData.contents); // 매장 리스트
          setZoomLevel(16); // 줌 레벨
          setZoneMapView({ zoneId: isZoneId, regionId: selectedRegionId, lat: response.latitudeAvg, lng: response.longitudeAvg, zoom: 16 });
        } else {
          // 서울 전용 경로에서는 지역 ID를 사용하지 않는다.
          if (selectedRegionId === null) {
            setStoreList([]);
            setTotalPages(0);
            setCurrentPage(1);
            return;
          }

          const response = await getZoneStoreListAPI(
            selectedRegionId,
            isZoneId,
            currentPage,
            isMobile ? 6 : 10,
            sortStatus,
          );
          if (!isActive) return;
          setTotalPages(response.storeData.totalPages);
          setCenterLatAndLng({
            // 구역 중앙 좌표
            lat: response.latitudeAvg,
            lng: response.longitudeAvg,
          });
          setStoreList(response.storeData.contents); // 매장 리스트
          setZoomLevel(14); // 줌 레벨
          setZoneMapView({ zoneId: isZoneId, regionId: selectedRegionId, lat: response.latitudeAvg, lng: response.longitudeAvg, zoom: 14 });
        }
      } catch (error) {
        if (!isActive) return;
        console.error('구역 매장 목록 데이터를 불러오는 중 오류 발생:', error);
        setStoreList([]);
        setTotalPages(0);
      }
    };
    fetchData();

    return () => {
      isActive = false;
    };
  }, [isZoneId, currentPage, selectedRegionId, setCenterLatAndLng, setStoreList, setZoomLevel, setZoneMapView, setCurrentPage, sortStatus, isMobile]);

  // 빈 문자열과의 기존 숫자 비교 결과를 보존한다.
  const hasNextPage = hasRequiredIds && (totalPages === '' ? currentPage < 0 : currentPage < totalPages);

  // 페이지 이동
  const handlePageClick = (page: number) => {
    setCurrentPage(page);
  };
  // 이전 페이지 이동
  const handlePrevPage = () => {
    if (hasRequiredIds && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };
  // 다음 페이지 이동
  const handleNextPage = () => {
    if (hasNextPage) {
      setCurrentPage(currentPage + 1);
    }
  };

  // 역 이름 포맷팅 (잠실 -> '역' 제거)
  const formatStationName = (stationName: string, zoneName: string | null) => {
    if (!stationName) return '';
    if (zoneName === '잠실') {
      return stationName.replace(/역$/, '');
    }
    return stationName;
  };

  const isSmallStationSize = stationDisplayZoneName === '잠실';

  return (
    <ComponentWrapper>
      <ContentWrapper>
        {/* 돌아가기 버튼 영역 */}
        {isMobile && (
          <GoBackButtonWrapper>
            <MobileLeftArrowIcon {...pressable} aria-label="역 목록으로" onClick={handleStationSelect} />
            <GoBackText {...pressable} onClick={handleStationSelect}>지역 선택으로 돌아가기</GoBackText>
          </GoBackButtonWrapper>
        )}

        {/* 타이틀 영역 */}
        <TitleWrapper>
          <StationTitleWrapper>
            <StationTitle>{CapitalZoneName}</StationTitle>
            <StationDescription>
              총 {CapitalStoreCount}개의 매장, {CapitalThemeCount}개의 테마가 있습니다
            </StationDescription>
          </StationTitleWrapper>
          <StationListWrapper $isSmallSize={isSmallStationSize}>
            {isZoneId !== null && isZoneId > 0 && isZoneId < 17
              ? stationList.map((station, index) => (
                  <StationList key={index}>
                    {/* 호선 아이콘 렌더링 */}
                    {station.stationLineList.map((line, lineIndex) => {
                      const lineIcon = stationLineConversion(line);
                      return lineIcon ? (
                        <StationLineIconWrapper key={lineIndex} $isSmallSize={isSmallStationSize}>
                          <img src={lineIcon} alt="" />
                        </StationLineIconWrapper>
                      ) : null;
                    })}

                    {/* 역 이름 */}
                    <StationListName $isSmallSize={isSmallStationSize}>
                      {formatStationName(station.stationName, stationDisplayZoneName)}
                    </StationListName>
                  </StationList>
                ))
              : null}
          </StationListWrapper>
        </TitleWrapper>

        {/* 리스트 영역 */}
        <ListWrapper>
          <ListTitleWrapper>
            <ListNumber>매장 목록 &#40;{CapitalStoreCount}&#41;</ListNumber>
            {/* 정렬 버튼 */}
            <FilterWrapper ref={sortRef} {...pressable} aria-expanded={isSortOpen} onClick={() => setIsSortOpen((prev) => !prev)}>
              <FilterName>
                {sortStatus === 'RECOMMEND' ? '추천 순' : sortStatus === 'MANY_THEME' ? '테마 많은 순' : '가나다 순'}
              </FilterName>
              <StyledDownArrowIcon $isSortOpen={isSortOpen} />
              {isSortOpen && (
                <SortModalWrapper>
                  <SortOption {...pressable} onClick={() => handleSortSelect('RECOMMEND')}>
                    <SortText>추천 순</SortText>
                  </SortOption>
                  <SortOption {...pressable} onClick={() => handleSortSelect('MANY_THEME')}>
                    <SortText>테마 많은 순</SortText>
                  </SortOption>
                  <SortOption {...pressable} onClick={() => handleSortSelect('NAME')}>
                    <SortText>가나다 순</SortText>
                  </SortOption>
                </SortModalWrapper>
              )}
            </FilterWrapper>
          </ListTitleWrapper>
        </ListWrapper>
        {/* 매장 목록 */}
        <StoreList>
          {hasRequiredIds && storeList.map((store, index) => (
            <ListItem
              key={index}
              {...pressable}
              onClick={() => {
                handleStoreSelect(store.storeId);
                setCenterLatAndLng({ lat: store.latitude, lng: store.longitude });
                setZoomLevel(18);
              }}
            >
              <ItemTitleWrapper>
                {store.isAwarded && <StyledAwardsIcon />}
                <ItemName>{store.storeName}</ItemName>
                <ItemNumber>&#40;{store.themeCount}&#41;</ItemNumber>
              </ItemTitleWrapper>
              <ArrowWrapper>
                {(isZoneId === 0 || (isZoneId !== null && isZoneId > 16)) && Array.isArray(store.stationLineList) && store.stationName && (
                  <ListStationWrapper>
                    {store.stationLineList.map((line, lineIndex) => {
                      const lineIcon = stationLineConversion(line);
                      return lineIcon ? (
                        <StationLineIconWrapper key={lineIndex}>
                          <img src={lineIcon} alt="" />
                        </StationLineIconWrapper>
                      ) : null;
                    })}
                    <StationListName>{store.stationName}</StationListName>
                  </ListStationWrapper>
                )}
                <StyledArrowIcon />
              </ArrowWrapper>
            </ListItem>
          ))}
        </StoreList>
      </ContentWrapper>

      {/* 페이징 영역 */}
      <PagingWrapper>
        <StyledLeftArrowIcon {...pressable} aria-label="이전 페이지" $hasNextPage={hasRequiredIds && currentPage > 1} onClick={handlePrevPage} />
        <PageNumberWrapper>
          {hasRequiredIds && [...(totalPages === '' ? [totalPages] : Array<undefined>(totalPages))].map((_, idx) => {
            const page = idx + 1;
            const isActive = currentPage === page;

            return (
              <PageItem key={page} {...pressable} aria-current={isActive ? 'page' : undefined} $isActive={isActive} onClick={() => handlePageClick(page)}>
                <PageButton $isActive={isActive}>{page}</PageButton>
              </PageItem>
            );
          })}
        </PageNumberWrapper>
        <StyledRightArrowIcon {...pressable} aria-label="다음 페이지" $hasNextPage={hasNextPage} onClick={handleNextPage} />
      </PagingWrapper>
    </ComponentWrapper>
  );
}

export default StationCard;

// CSS
const ComponentWrapper = styled.div`
  border-radius: 1.25em;
  padding: 1.875em 2.5em;
  box-sizing: border-box;
  display: flex;
  width: 34.375em;
  height: 55.375em;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
  flex-shrink: 0;
  background: var(--RIU_Monochrome-20, #f0f0f4);
  pointer-events: auto;

  // 창이 낮으면 카드 위쪽이 헤더 밑으로 잘림 → 화면 높이에 맞추고 카드 안에서 스크롤
  @media (min-width: 769px) {
    max-height: 100%;
    overflow-y: auto;
    scrollbar-width: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }

  @media (max-width: 768px) {
    border-radius: 0;
    padding: 1.5em;
    width: 100%;
    height: 100%;
  }
`;

const ContentWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.875em;
  flex-shrink: 0;

  @media (max-width: 768px) {
    width: 100%;
  }
`;

const GoBackButtonWrapper = styled.div`
  font-size: 1.2em;
  display: flex;
  box-sizing: border-box;
  align-items: center;
  align-self: stretch;
`;

const MobileLeftArrowIcon = styled(LeftArrowIcon)`
  padding-right: 0.625em;
  width: 1.25em;
  height: 1.25em;
  fill: #717486;
  cursor: pointer;
`;

const GoBackText = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  font-family: 'Pretendard-Medium';
  line-height: normal;
  cursor: pointer;
`;

const TitleWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.25em;
`;

const StationTitleWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.625em;
`;

const StationTitle = styled.div`
  color: var(--RIU_Primary-600, #303281);
  text-align: center;
  font-family: 'Pretendard-Bold';
  font-size: 1.75em;
  line-height: normal;
`;

const StationDescription = styled.div`
  color: var(--RIU_Monochrome-600, #414152);
  text-align: center;
  font-family: 'Pretendard-Medium';
  font-size: 1em;
  line-height: normal;
`;

const StationListWrapper = styled.div<{ $isSmallSize: boolean }>`
  display: flex;
  width: 29em;
  height: 1.8125em;
  align-items: center;
  gap: ${({ $isSmallSize }) => ($isSmallSize ? '1.625em' : '1.875em')};
`;

const StationList = styled.div`
  display: flex;
  height: 1.8125em;
  align-items: center;
  gap: 0.375em;
`;

const StationLineIconWrapper = styled.div<{ $isSmallSize?: boolean }>`
  width: ${({ $isSmallSize }) => ($isSmallSize ? '1em' : '1.25em')};
  height: ${({ $isSmallSize }) => ($isSmallSize ? '1em' : '1.25em')};
  img {
    width: 100%;
    height: 100%;
  }
`;

const StationListName = styled.div<{ $isSmallSize?: boolean }>`
  color: var(--RIU_Monochrome-500, #515467);
  text-align: center;
  font-family: 'Pretendard-Medium';
  font-size: ${({ $isSmallSize }) => ($isSmallSize ? '0.75em' : '0.875em')};
`;

const ListWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.25em;
  align-self: stretch;
`;

const ListTitleWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  align-self: stretch;
`;

const ListNumber = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  text-align: center;
  font-family: 'Pretendard-SemiBold';
  font-size: 1.125em;
  line-height: 1.25em;
`;

const FilterWrapper = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.375em;
  cursor: pointer;
  position: relative;
`;

const FilterName = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  font-family: 'Pretendard-SemiBold';
  font-size: 0.875em;
  line-height: 1.25em;
`;

const StyledDownArrowIcon = styled(DownArrowIcon)<{ $isSortOpen: boolean }>`
  width: 1.25em;
  height: 1.25em;
  transition: transform 0.2s ease-in-out;
  transform: rotate(${(props) => (props.$isSortOpen ? 180 : 0)}deg);

  path {
    fill: var(--RIU_Monochrome-200, #717486);
  }
`;

const SortModalWrapper = styled.div`
  position: absolute;
  top: 150%;
  right: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  z-index: 10;
`;

const SortOption = styled.div`
  border-bottom: 1px solid var(--RIU_Monochrome-50, #d6d6df);
  padding: 0em 1.25em;
  box-sizing: border-box;
  width: 11.875em;
  height: 2.5em;
  display: flex;
  align-items: center;
  gap: 0.625em;
  background: var(--RIU_Monochrome-30, #e7e8ed);
  cursor: pointer;
`;

const SortText = styled.div`
  color: var(--RIU_Monochrome-200, #717486);
  font-family: 'Pretendard-Medium';
  font-size: 0.875em;
  line-height: normal;
`;

const StoreList = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.625em;
  align-self: stretch;
`;

const ListItem = styled.div`
  border-radius: 3.125em;
  padding: 0em 1.25em;
  display: flex;
  height: 3.125em;
  justify-content: space-between;
  align-items: center;
  align-self: stretch;
  background: var(--RIU_Monochrome-40, #dfdfe6);
  cursor: pointer;
`;

const ItemTitleWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.625em;
`;

const StyledAwardsIcon = styled(AwardsIcon)`
  width: 1.25em;
  height: 1.25em;
`;

const ItemName = styled.div`
  color: var(--RIU_Monochrome-400, #616277);
  font-family: 'Pretendard-Bold';
  font-size: 1em;
  line-height: normal;
`;

const ItemNumber = styled.div`
  color: var(--RIU_Monochrome-100, #818496);
  font-family: 'Pretendard-Medium';
  font-size: 1em;
  line-height: normal;
`;

const ArrowWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.625em;
`;

const ListStationWrapper = styled.div`
  display: flex;
  height: 1.8125em;
  align-items: center;
  gap: 0.375em;
`;

const StyledArrowIcon = styled(ArrowIcon)`
  width: 1.25em;
  height: 1.25em;
`;

const PagingWrapper = styled.div`
  display: flex;
  width: 29em;
  justify-content: space-between;
  align-items: center;

  @media (max-width: 768px) {
    width: 100%;
  }
`;

const StyledLeftArrowIcon = styled(LeftArrowIcon)<{ $hasNextPage: boolean }>`
  width: 1.25em;
  height: 1.25em;
  fill: ${(props) => (props.$hasNextPage ? 'var(--RIU_Primary-300, #5B6ACC)' : 'var(--RIU_Monochrome-80, #A1A4B5)')};
  cursor: ${(props) => (props.$hasNextPage ? 'pointer' : 'default')};
`;
const StyledRightArrowIcon = styled(RightArrowIcon)<{ $hasNextPage: boolean }>`
  width: 1.25em;
  height: 1.25em;
  fill: ${(props) => (props.$hasNextPage ? 'var(--RIU_Primary-300, #5B6ACC)' : 'var(--RIU_Monochrome-80, #A1A4B5)')};
  cursor: ${(props) => (props.$hasNextPage ? 'pointer' : 'default')};
`;

const PageNumberWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.625em;
`;

const PageItem = styled.div<{ $isActive: boolean }>`
  display: flex;
  width: 2em;
  height: 2em;
  justify-content: center;
  align-items: center;
  border-radius: 999px;
  background: ${({ $isActive }) => ($isActive ? 'var(--RIU_Primary-300, #5B6ACC)' : 'transparent')};
  cursor: pointer;
  transition: background-color 0.2s ease-in-out;

  &:hover {
    background: ${({ $isActive }) => ($isActive ? 'var(--RIU_Primary-300, #5B6ACC)' : 'rgba(91, 106, 204, 0.12)')};
  }
`;

const PageButton = styled.div<{ $isActive: boolean }>`
  color: ${({ $isActive }) => ($isActive ? 'var(--RIU_Monochrome-10, #F9F9FB)' : 'var(--RIU_Monochrome-80, #A1A4B5)')};
  font-family: 'Pretendard-SemiBold';
  font-size: 0.875em;
  line-height: 1;
  user-select: none;
`;
