import { track, trackListFilter } from '../shared/utils/analytics';
import { pressable } from '../shared/utils/pressable';
import { useState, useEffect, useRef, useCallback } from 'react';
import styled from 'styled-components';
import GoogleMapComponent from '../features/location/ui/GoogleMapComponent';
import MarkerIcon from '../shared/assets/icons/location/markerIcon.svg?react';
import ArrowIcon from '../shared/assets/icons/common/arrow/rightArrow.svg?react';
import StationCard from '../features/location/ui/StationCard';
import StoreCard from '../features/location/ui/StoreCard';
import { useRecoilState, useRecoilValue, useResetRecoilState } from 'recoil';
import {
  stationCardVisible,
  storeCardVisible,
  zoneId,
  storePageNumber,
  locationRegionId,
  zoneName,
  storeCount,
  themeCount,
  selectedLocationRegionId,
  locationStoreId,
  storeInfoList,
  centerLatAndLng,
  zoomLevel,
  zoneMapView,
} from '../features/location/model/locationAtom';
import { getLocationZonesAPI } from '../features/location/api/locationAPI';
import useDevice from '../shared/hooks/useDevice';
import { Sheet } from 'react-modal-sheet';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import type { Location } from 'react-router-dom';
import type { SheetRef } from 'react-modal-sheet';
import type { RegionId, ZoneResponse } from '../features/location/api/types';

interface LocationEntryState {
  regionId: RegionId;
  zoneName: string;
}

function LocationPage() {
  // 초기 구역 세팅 관련 상태 관리
  const location: Location<LocationEntryState | null> = useLocation();
  const [entryRegionId, setEntryRegionId] = useState<RegionId | null | undefined>(location.state?.regionId);
  const [entryZoneName, setEntryZoneName] = useState<string | null | undefined>(location.state?.zoneName);
  const navigate = useNavigate();

  // 진입 state는 한 번만 쓰고 지움 → 테마 상세에서 뒤로 와도 처음 구역으로 되돌리지 않음(LevelTabSection 방식)
  useEffect(() => {
    if (location.state) navigate('.', { replace: true, state: null });
  }, [location.state, navigate]);

  // 상태 관리
  const [selectedStationIndices, setSelectedStationIndices] = useState<Record<RegionId, number | null>>({
    1: null, // 서울
    2: null, // 경기/인천
  });
  const [isStationListVisible, setIsStationListVisible] = useState(true);
  const [isStationCardVisible, setIsStationCardVisible] = useRecoilState(stationCardVisible);
  const [isStoreCardVisible, setIsStoreCardVisible] = useRecoilState(storeCardVisible);
  const [stationList, setStationList] = useState<ZoneResponse[]>([]); // 역 목록 상태
  const [regionId, setRegionId] = useRecoilState(locationRegionId); // 지역 아이디 상태
  const [selectedZoneName, setZoneName] = useRecoilState(zoneName);
  const [, setStoreCount] = useRecoilState(storeCount); // 구역별 매장 개수
  const [, setThemeCount] = useRecoilState(themeCount); // 구역별 테마 개수
  const [, setIsZoneId] = useRecoilState(zoneId);
  const [, setCurrentPage] = useRecoilState(storePageNumber);
  const [, setSelectedRegionId] = useRecoilState(selectedLocationRegionId);

  const storeId = useRecoilValue(locationStoreId);
  const storeList = useRecoilValue(storeInfoList);
  const navigationType = useNavigationType();
  const [mapCenter, setMapCenter] = useRecoilState(centerLatAndLng);
  const [mapZoom, setMapZoom] = useRecoilState(zoomLevel);
  const resetMapCenter = useResetRecoilState(centerLatAndLng);
  const resetMapZoom = useResetRecoilState(zoomLevel);
  const zoneView = useRecoilValue(zoneMapView);

  // 메뉴·메인 버튼으로 새로 들어오면 보던 카드를 닫고 지역 홈부터. 보던 곳은 토스트로 바로가기(#553). 뒤로가기(POP)는 그대로(#489)
  const [resumeCard, setResumeCard] = useState<{ name: string; isStore: boolean; center: typeof mapCenter; zoom: number } | null>(null);
  useEffect(() => {
    if (navigationType === 'POP' || !(isStationCardVisible || isStoreCardVisible)) return;
    const storeName = isStoreCardVisible ? storeList.find((s) => s.storeId === storeId)?.storeName : null;
    const name = storeName ?? selectedZoneName;
    setIsStationCardVisible(false);
    setIsStoreCardVisible(false);
    resetMapCenter(); // 지도도 처음 위치로 (#557)
    resetMapZoom();
    // 메인에서 구역을 골라 들어온 경우는 그 구역을 보여 주므로 안내하지 않음
    if (!location.state && name) setResumeCard({ name, isStore: isStoreCardVisible, center: mapCenter, zoom: mapZoom });
    // 처음 진입할 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!resumeCard) return;
    const timer = setTimeout(() => setResumeCard(null), 5000);
    return () => clearTimeout(timer);
  }, [resumeCard]);
  const handleResume = () => {
    if (!resumeCard) return;
    if (resumeCard.isStore) setIsStoreCardVisible(true);
    else setIsStationCardVisible(true);
    setMapCenter(resumeCard.center);
    setMapZoom(resumeCard.zoom);
    setResumeCard(null);
  };

  const activeRegionId = entryRegionId ?? regionId;
  const isSeoulCheck = activeRegionId === 1;

  const sheetRef = useRef<SheetRef>(null);

  // 스냅 포인트
  const snapPoints = [0, 26, 0.5, 1];
  const COLLAPSED_INDEX = 1; // 외부 클릭 시 내려가는 피크 위치
  const HALF_INDEX = 2; // 절반
  const OPEN_INDEX = 3; // 처음 열릴 때 위치
  const [snapIndex, setSnapIndex] = useState(OPEN_INDEX);

  // 반응형 함수
  const { isMobile } = useDevice();

  // 화면 회전 등으로 모바일↔PC가 바뀌면 한 페이지 매장 수(6↔10)가 달라져 같은 페이지 번호가 범위를 벗어날 수 있음 → 1페이지로
  const prevIsMobile = useRef(isMobile);
  useEffect(() => {
    if (prevIsMobile.current === isMobile) return;
    prevIsMobile.current = isMobile;
    setCurrentPage(1);
  }, [isMobile, setCurrentPage]);

  // 카카오맵·네이버지도식 시트 제스처
  // - 시트가 덜 올라와 있으면 본문 어디를 밀어도 시트가 따라 움직임
  // - 끝까지 올라오면 목록 스크롤, 목록 맨 위에서 아래로 당기면 시트가 내려감
  const [sheetContentEl, setSheetContentEl] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sheetContentEl;
    if (!el) return;
    const PEEK = snapPoints[COLLAPSED_INDEX];
    let startY = 0;
    let startSheetY = 0;
    let lastY = 0;
    let lastT = 0;
    let velocity = 0;
    let mode: 'sheet' | 'scroll' | null = null;
    let scroller: HTMLElement | null = null;

    const findScroller = (target: EventTarget | null) => {
      for (let n = target as HTMLElement | null; n && n !== el; n = n.parentElement) {
        const { overflowY } = getComputedStyle(n);
        if ((overflowY === 'auto' || overflowY === 'scroll') && n.scrollHeight > n.clientHeight) return n;
      }
      return null;
    };

    const onStart = (e: TouchEvent) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      startY = lastY = e.touches[0].clientY;
      lastT = e.timeStamp;
      velocity = 0;
      startSheetY = sheet.y.get();
      mode = null;
      scroller = findScroller(e.target);
    };

    const onMove = (e: TouchEvent) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      const y = e.touches[0].clientY;
      const dy = y - startY;
      if (mode === null) {
        const isFullyOpen = startSheetY <= 1;
        const pullingDownAtTop = dy > 0 && (!scroller || scroller.scrollTop <= 0);
        mode = !isFullyOpen || pullingDownAtTop ? 'sheet' : 'scroll';
      }
      if (mode !== 'sheet') return;
      e.preventDefault();
      velocity = (y - lastY) / Math.max(e.timeStamp - lastT, 1);
      lastY = y;
      lastT = e.timeStamp;
      sheet.y.set(Math.min(Math.max(startSheetY + dy, 0), sheet.height - PEEK));
    };

    const onEnd = () => {
      const sheet = sheetRef.current;
      if (!sheet || mode !== 'sheet') return;
      mode = null;
      // 스냅 인덱스 1~3의 y 위치 (y = 0 이 완전히 열림)
      const ys = [sheet.height - PEEK, sheet.height * 0.5, 0];
      const current = sheet.y.get();
      let target = ys.reduce((best, v, i) => (Math.abs(v - current) < Math.abs(ys[best] - current) ? i : best), 0);
      // 빠르게 튕기면 그 방향의 다음 위치로
      if (velocity < -0.5) {
        const up = ys.findIndex((v) => v < current - 1);
        if (up !== -1) target = up;
      }
      if (velocity > 0.5) {
        const down = ys.map((v) => v > current + 1).lastIndexOf(true);
        if (down !== -1) target = down;
      }
      sheet.snapTo(target + 1);
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheetContentEl]);

  // 지역 선택 핸들러
  const handleLocationCheck = (id: RegionId) => {
    const regionName = id === 1 ? '서울' : '경기/인천';
    track('select_region', { region_name: regionName });
    if (id !== activeRegionId) trackListFilter('지역목록', 'region', regionName);
    setEntryRegionId(null);
    setEntryZoneName(null);
    setIsStationListVisible(true);
    setRegionId(id);
    setCurrentPage(1);
  };

  // 역 선택 핸들러
  const handleStationClick = (data: ZoneResponse) => {
    track('select_region', {
      region_name: data.zoneName,
      region_group: activeRegionId === 1 ? '서울' : '경기/인천',
      theme_count: data.themeCount,
    });
    if (data.zoneName !== selectedZoneName) trackListFilter('지역목록', 'region', data.zoneName);
    handleStationSelect(data);
  };

  const handleStationSelect = useCallback((data: ZoneResponse) => {
    setIsStationCardVisible(true);
    setIsStoreCardVisible(false);

    setSelectedRegionId(activeRegionId); // 현재 탐색 중인 지역을 상세 카드용으로 저장
    setIsZoneId(data.zoneId);
    setZoneName(data.zoneName);
    setStoreCount(data.storeCount);
    setThemeCount(data.themeCount);
    setCurrentPage(1);
    // 같은 구역을 다시 고르면 값이 그대로라 매장 조회가 다시 돌지 않는다. 저장해 둔 구역 화면으로 직접 되돌린다 (#602)
    if (zoneView && zoneView.zoneId === data.zoneId && zoneView.regionId === activeRegionId) {
      setMapCenter({ lat: zoneView.lat, lng: zoneView.lng });
      setMapZoom(zoneView.zoom);
    }
  }, [activeRegionId, zoneView, setMapCenter, setMapZoom, setCurrentPage, setIsStationCardVisible, setIsStoreCardVisible, setIsZoneId, setSelectedRegionId, setStoreCount, setThemeCount, setZoneName]);

  // 구역 목록 조회
  useEffect(() => {
    if (!activeRegionId) return;

    setStationList([]);
    let isActive = true;

    const fetchData = async () => {
      try {
        const response = await getLocationZonesAPI(activeRegionId);
        if (!isActive) return;
        setStationList(response);
      } catch (error) {
        console.error('구역별 역 목록 데이터를 불러오는 중 오류 발생:', error);
      }
    };

    fetchData();

    return () => {
      isActive = false;
    };
  }, [activeRegionId]);

  useEffect(() => {
    if (entryRegionId != null) {
      setRegionId(entryRegionId);
      setCurrentPage(1);
      setEntryRegionId(null);
    }
  }, [entryRegionId, setCurrentPage, setRegionId]);

  useEffect(() => {
    if (!entryZoneName) return;
    if (!stationList?.length) return;

    const targetIndex = stationList.findIndex((s) => s.zoneName === entryZoneName);
    if (targetIndex === -1) return;

    const targetStation = stationList[targetIndex];
    handleStationSelect(targetStation);

    setSelectedStationIndices((prev) => ({
      ...prev,
      [activeRegionId]: targetIndex,
      [activeRegionId === 1 ? 2 : 1]: null,
    }));

    setEntryZoneName(null);
  }, [entryZoneName, stationList, activeRegionId, handleStationSelect]);

  return (
    <PageWrapper $isMobile={isMobile}>
      {/* 지도 영역 */}
      {/* 모바일에서 시트가 접힌 채 핀을 누르면 매장 카드가 보이도록 절반까지 펼침 */}
      <GoogleMapComponent
        onStoreSelect={() => {
          if (snapIndex < HALF_INDEX) sheetRef.current?.snapTo(HALF_INDEX);
        }}
      />

      {!isMobile ? (
        <OverlayWrapper>
          {/* 지역 선택 영역 */}
          <LocationButtonWrapper>
            <LocationButton {...pressable} $isSeoulCheck={isSeoulCheck} onClick={() => handleLocationCheck(1)}>
              <StyledMarkerIcon $isSeoulCheck={isSeoulCheck} />
              <LocationText>서울</LocationText>
            </LocationButton>
            <LocationButton {...pressable} $isSeoulCheck={!isSeoulCheck} onClick={() => handleLocationCheck(2)}>
              <StyledMarkerIcon $isSeoulCheck={!isSeoulCheck} />
              <LocationText>경기/인천</LocationText>
            </LocationButton>
          </LocationButtonWrapper>

          {/* 역 선택 영역 */}
          <StationListWrapper $isVisible={isStationListVisible}>
            {stationList.map((station, index) => (
              <StationList
                key={index}
                {...pressable}
                $isSelected={selectedStationIndices[activeRegionId] === index}
                onClick={() => {
                  handleStationClick(station);
                  setSelectedStationIndices({
                    [activeRegionId]: index,
                    [activeRegionId === 1 ? 2 : 1]: null,
                  });
                }}
              >
                <StationTitle>{station.zoneName}</StationTitle>
                <ListEnterWrapper>
                  <StoreNumber>{station.storeCount}</StoreNumber>
                  <StyledArrowIcon />
                </ListEnterWrapper>
              </StationList>
            ))}
          </StationListWrapper>

          {/* 옆 버튼 */}
          <SideButtonWrapper>
            <SideButton
              {...pressable}
              aria-label={isStationListVisible ? '구역 목록 접기' : '구역 목록 펼치기'}
              onClick={() => {
                setIsStationListVisible(!isStationListVisible);
              }}
            >
              <SideButtonArrow $openState={isStationListVisible} />
            </SideButton>
          </SideButtonWrapper>

          {/* 역 카드 영역 */}
          {isStationCardVisible && <StationCard />}

          {/* 매장 카드 영역 */}
          {isStoreCardVisible && <StoreCard />}
        </OverlayWrapper>
      ) : (
        <>
          {/* 모바일 바텀시트 */}
          <Sheet
            ref={sheetRef}
            isOpen={true}
            initialSnap={OPEN_INDEX}
            snapPoints={snapPoints}
            // 기본 9999면 투명 백드롭이 헤더(3000)까지 덮어 햄버거·로고 첫 탭을 가로챔 → 헤더 아래로
            style={{ zIndex: 2990 }}
            onClose={() => sheetRef.current?.snapTo(COLLAPSED_INDEX)}
            onSnap={(index) => {
              setSnapIndex(index);

              // 사용자가 아래로 끝까지 내려서 닫히려는 동작을 하면
              // 실제로 닫지 않고, 외부 클릭과 동일한 피크 위치로 이동
              if (index === 0) {
                sheetRef.current?.snapTo(COLLAPSED_INDEX);
              }
            }}
          >
            <Sheet.Container style={{ fontSize: '0.7rem', maxHeight: '80vh', zIndex: 3000 }}>
              {/* 손잡이(드래그 핸들) */}
              <Sheet.Header>
                <HeaderDragHandle />
              </Sheet.Header>

              {/* 라이브러리 본문 드래그는 목록 터치 스크롤을 막아(touch-action: pan-x) 끄고, 위 제스처 처리로 대신함 */}
              <Sheet.Content disableDrag ref={setSheetContentEl}>
                {!(isStationCardVisible || isStoreCardVisible) && (
                  // 역 목록 화면
                  <MobileSheetBody>
                    {/* 지역 선택 영역 */}
                    <LocationButtonWrapper>
                      <LocationButton {...pressable} $isSeoulCheck={isSeoulCheck} onClick={() => handleLocationCheck(1)}>
                        <StyledMarkerIcon $isSeoulCheck={isSeoulCheck} />
                        <LocationText>서울</LocationText>
                      </LocationButton>
                      <LocationButton {...pressable} $isSeoulCheck={!isSeoulCheck} onClick={() => handleLocationCheck(2)}>
                        <StyledMarkerIcon $isSeoulCheck={!isSeoulCheck} />
                        <LocationText>경기/인천</LocationText>
                      </LocationButton>
                    </LocationButtonWrapper>

                    {/* 역 리스트 (폭만 100%로) */}
                    <MobileStationListWrapper>
                      {stationList.map((station, index) => (
                        <StationList
                          key={index}
                          {...pressable}
                          $isSelected={selectedStationIndices[activeRegionId] === index}
                          onClick={() => {
                            handleStationClick(station);
                            setSelectedStationIndices({
                              [activeRegionId]: index,
                              [activeRegionId === 1 ? 2 : 1]: null,
                            });
                            // 필요시 선택 후 피크로 접기: sheetRef.current?.snapTo(0);
                          }}
                        >
                          <StationTitle>{station.zoneName}</StationTitle>
                          <ListEnterWrapper>
                            <StoreNumber>{station.storeCount}</StoreNumber>
                            <StyledArrowIcon />
                          </ListEnterWrapper>
                        </StationList>
                      ))}
                    </MobileStationListWrapper>

                    {/* === 끝 === */}
                  </MobileSheetBody>
                )}

                {/* 매장 목록 화면 */}
                {isStationCardVisible && (
                  <MobileSheetBody>
                    <StationCard />
                  </MobileSheetBody>
                )}

                {/* 테마 목록 화면 */}
                {isStoreCardVisible && (
                  <MobileSheetBody>
                    <StoreCard />
                  </MobileSheetBody>
                )}
              </Sheet.Content>
            </Sheet.Container>

            {/* 바깥(딤) 탭 -> 피크로 접힘 */}
            {snapIndex === OPEN_INDEX && (
              <Sheet.Backdrop
                onTap={() => sheetRef.current?.snapTo(COLLAPSED_INDEX)}
                style={{ backgroundColor: 'transparent', zIndex: 2990 }}
              />
            )}
          </Sheet>
        </>
      )}
      {resumeCard && (
        <ResumeToast role="status">
          <span>{resumeCard.name} 보던 중이었어요</span>
          <ResumeButton type="button" onClick={handleResume}>바로가기</ResumeButton>
        </ResumeToast>
      )}
    </PageWrapper>
  );
}

export default LocationPage;

// CSS
const PageWrapper = styled.div<{ $isMobile: boolean }>`
  font-size: 0.6rem; // 임의로 지정
  margin-top: ${({ $isMobile }) => ($isMobile ? '4.375rem' : '5.625rem')}; // 헤더높이
  width: 100vw;
  height: calc(100vh - ${({ $isMobile }) => ($isMobile ? '4.375rem' : '5.625rem')} - 2.375rem); // 100vh-헤더-풋터
  position: absolute;
  display: flex;
`;

const OverlayWrapper = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  z-index: 10;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  pointer-events: none;
`;

const LocationButtonWrapper = styled.div`
  font-size: 1.5em; // 임의로 지정
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  align-self: stretch;
  background: var(--RIU_Monochrome-10, #f9f9fb);
  z-index: 300;
  pointer-events: auto;

  @media (max-width: 768px) {
    background: var(--RIU_Monochrome-30, #e7e8ed);
  }
`;

const LocationButton = styled.div<{ $isSeoulCheck: boolean }>`
  border-bottom: 1px solid var(--RIU_Monochrome-50, #d6d6df);
  width: 4.375em;
  height: 4.375em;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 0.625em;
  background: ${(props) =>
    props.$isSeoulCheck ? 'var(--RIU_Primary-100, #718FF2)' : 'var(--RIU_Monochrome-10, #F9F9FB)'};
  color: ${(props) =>
    props.$isSeoulCheck ? 'var(--RIU_Monochrome-10, #F9F9FB)' : 'var(--RIU_Monochrome-500, #515467)'};
  line-height: normal;
  cursor: pointer;
  transition: all 0.2s ease-in-out;
`;

const StyledMarkerIcon = styled(MarkerIcon)<{ $isSeoulCheck: boolean }>`
  width: 1.875em;
  height: 1.875em;
  fill: ${(props) => (props.$isSeoulCheck ? 'var(--RIU_Monochrome-10, #F9F9FB)' : 'var(--RIU_Primary-100, #718FF2)')};
  transition: all 0.2s ease-in-out;
`;

const LocationText = styled.div`
  font-family: 'Pretendard-Bold';
  font-size: 0.75em;
`;

const SideButtonWrapper = styled.div`
  margin-right: 1.875em;
  height: 100%;
  display: flex;
  align-items: center;
  cursor: pointer;
  pointer-events: auto;
`;

const SideButton = styled.div`
  font-size: 1.5em; // 임의로 지정
  border-radius: 0em 0.625em 0.625em 0em;
  display: flex;
  width: 1.25em;
  height: 4.375em;
  justify-content: center;
  align-items: center;
  gap: 0.625em;
  background: #fff;
`;

const SideButtonArrow = styled(ArrowIcon)<{ $openState: boolean }>`
  width: 0.9375em;
  height: 0.9375em;
  fill: var(--RIU_Primary-80, #8da3ff);
  transform: rotate(${(props) => (props.$openState ? '-180deg' : '0deg')});
  transition: all 0.3s ease;
`;

const StationListWrapper = styled.div<{ $isVisible: boolean }>`
  font-size: 1.3em; // 임의로 지정
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  background: var(--RIU_Monochrome-100, #818496);
  overflow-x: hidden;
  overflow-y: auto;
  pointer-events: auto;

  transition:
    width 0.2s ease,
    transform 0.2s ease-out;

  width: ${(props) => (props.$isVisible ? '15em' : '0')};
  transform: ${(props) => (props.$isVisible ? 'translateX(0)' : 'translateX(-100%)')};
  pointer-events: ${(props) => (props.$isVisible ? 'auto' : 'none')};

  &::-webkit-scrollbar {
    width: 0.5em;
    height: 0.5em;
    background: none;
  }
  &:hover::-webkit-scrollbar-thumb {
    border-radius: 3em;
    background-color: #8da3ff;
  }
`;

const StationTitle = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  font-family: 'Pretendard-Medium';
  font-size: 1em;
`;

const ListEnterWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.25em;
  cursor: pointer;
`;

const StoreNumber = styled.div`
  color: var(--RIU_Primary-80, #8da3ff);
  font-family: 'Pretendard-SemiBold';
  font-size: 0.875em;
`;

const StyledArrowIcon = styled(ArrowIcon)`
  width: 0.9375em;
  height: 0.9375em;

  path {
    fill: var(--RIU_Monochrome-200, #717486);
  }
`;

const StationList = styled.div<{ $isSelected: boolean }>`
  border-bottom: 1px solid var(--RIU_Monochrome-50, #d6d6df);
  padding: 0em 1.25em 0em 2.5em;
  box-sizing: border-box;
  display: flex;
  width: 15em;
  height: 3.125em;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
  background: ${(props) =>
    props.$isSelected ? 'var(--RIU_Monochrome-10, #F9F9FB)' : 'var(--RIU_Monochrome-20, #F0F0F4)'};
  line-height: normal;
  transition: background 0.1s ease;
  cursor: pointer;

  &:focus-visible {
    outline-offset: -2px; // 목록이 overflow로 바깥을 잘라 안쪽에 표시
  }

  &:hover {
    background: ${(props) =>
      props.$isSelected ? 'var(--RIU_Monochrome-10, #F9F9FB)' : 'var(--RIU_Primary-60, #A2ADFF)'};
    ${StationTitle} {
      color: ${(props) =>
        props.$isSelected ? 'var(--RIU_Monochrome-500, #515467)' : 'var(--RIU_Monochrome-10, #F9F9FB)'};
    }
    ${StoreNumber} {
      color: ${(props) => (props.$isSelected ? 'var(--RIU_Primary-80, #8DA3FF)' : 'var(--RIU_Primary-0, #E8EAFF)')};
    }
    ${StyledArrowIcon} {
      path {
        fill: ${(props) =>
          props.$isSelected ? 'var(--RIU_Monochrome-200, #717486)' : 'var(--RIU_Monochrome-10, #F9F9FB)'};
      }
    }
  }

  @media (max-width: 768px) {
    width: 100%;
  }
`;

// 모바일 시트
const HeaderDragHandle = styled.div`
  font-size: 1rem;
  border-radius: 0.625em;
  margin: 0.625em auto;
  width: 6.25em;
  height: 0.375em;
  background-color: var(--RIU_Monochrome-40, #dfdfe6);
`;

const MobileSheetBody = styled.div`
  height: 100%;
  display: flex;
  overflow: hidden;
`;

const MobileStationListWrapper = styled.div`
  font-size: 1.3em; // 임의로 지정
  width: 100%;
  overflow: auto;
  -webkit-overflow-scrolling: touch;

  // 스크롤바 제거
  scrollbar-width: none;
  -ms-overflow-style: none;
  &::-webkit-scrollbar {
    display: none;
  }
`;

// 보던 매장·구역 바로가기 토스트 (#553)
const ResumeToast = styled.div`
  position: fixed;
  left: 50%;
  bottom: 4rem;
  transform: translateX(-50%);
  z-index: 3100; // 모바일 시트(3000) 위
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1.25rem;
  border-radius: 0.625rem;
  background: rgba(33, 35, 46, 0.9);
  color: #fff;
  font-family: 'Pretendard-Medium';
  font-size: 0.875rem;
  white-space: nowrap;
  max-width: calc(100vw - 2rem);

  span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const ResumeButton = styled.button`
  flex-shrink: 0;
  border: none;
  padding: 0;
  background: none;
  color: var(--RIU_Primary-60, #a2adff);
  font-family: 'Pretendard-Bold';
  font-size: inherit;
  text-decoration: underline;
  cursor: pointer;
`;
