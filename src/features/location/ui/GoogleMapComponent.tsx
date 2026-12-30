import { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { useRecoilValue, useRecoilState } from 'recoil';
import {
  storeInfoList,
  centerLatAndLng,
  zoomLevel,
  storeCardVisible,
  stationCardVisible,
  locationStoreId,
} from '../model/locationAtom';
import { GoogleMap, MarkerF, OverlayView, useJsApiLoader } from '@react-google-maps/api';
import { googleMapStyles } from '../../../shared/styles/googleMapStyles';
import MarkerIcon from '../../../shared/assets/images/location/marker.png';
import AwardMarkerIcon from '../../../shared/assets/images/location/awardMarker.png';
import useDevice from '../../../shared/hooks/useDevice';
import type { StoreId } from '../api/types';
import type { LocationMapCenter } from '../model/locationAtom';
import { pressable } from '../../../shared/utils/pressable';

// 매 렌더 setOptions가 다시 불리지 않도록 컴포넌트 밖에 고정 (#671)
const options: google.maps.MapOptions = {
  styles: googleMapStyles, // 커스텀 ui
  zoomControl: true, // 확대 축소 버튼
  disableDefaultUI: true, // 기본 설정 초기화
  gestureHandling: 'greedy', // 모바일에서 한 손가락으로 지도 이동 (기본 auto는 두 손가락 필요)
};

const MAX_LIST_ZOOM = 16;
const EDGE_PADDING = 48;

// 데스크톱은 왼쪽 지역 버튼·구역 목록·매장 목록 카드, 모바일은 하단 시트가 지도를 덮으므로 그만큼 비우고 범위를 맞춘다 (#679)
function getMapPadding(mapDiv: HTMLElement, isMobile: boolean): google.maps.Padding {
  const rect = mapDiv.getBoundingClientRect();
  if (isMobile) {
    return { top: EDGE_PADDING, right: EDGE_PADDING, left: EDGE_PADDING, bottom: Math.round(rect.height * 0.5) };
  }
  const overlay = document.querySelector('[data-map-overlay]');
  let coveredRight = 0;
  overlay?.childNodes.forEach(node => {
    if (!(node instanceof HTMLElement)) return;
    const child = node.getBoundingClientRect();
    if (child.width > 0 && child.height > 0) coveredRight = Math.max(coveredRight, child.right - rect.left);
  });
  // 덮인 폭이 지도 대부분이면 핀 볼 자리가 없으니 최대 70%까지만 비움
  const left = Math.min(Math.max(coveredRight, 0), rect.width * 0.7);
  return { top: EDGE_PADDING, right: EDGE_PADDING, bottom: EDGE_PADDING, left: Math.round(left) + EDGE_PADDING };
}

function GoogleMapComponent({ onStoreSelect }: { onStoreSelect?: () => void }) {
  // 지도 스크립트는 지도 화면에서만 불러오고, 받기 전·실패 시에는 지도 칸만 비워 둠 (#432)
  const { isLoaded } = useJsApiLoader({ googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY });
  // 중앙 좌표
  const [centerState, setCenterLatAndLng] = useRecoilState(centerLatAndLng);
  // 매장 리스트
  const storeList = useRecoilValue(storeInfoList);
  // 줌 레벨
  const [zoomLevelState, setZoomLevel] = useRecoilState(zoomLevel);

  // 지도 우측으로 이동
  // const { isMobile } = useDevice();
  // 렌더마다 새 객체를 넘기면 시트·구역 목록을 접고 펼 때마다 지도가 구역 중심으로 되돌아감 (#671)
  // → 중앙 좌표 상태가 새로 정해질 때(구역·매장 선택, 같은 좌표 재선택 포함)만 새 객체로 넘김
  const adjustedCenter = useMemo<LocationMapCenter>(() => ({
    lat: centerState.lat,
    lng: centerState.lng,
    // lng: centerState.lng - (isMobile ? 0 : 0.005),
  }), [centerState]);

  // 상태 관리 (핀 클릭 시 매장 포커싱)
  const [, setIsStoreCardVisible] = useRecoilState(storeCardVisible);
  const [, setIsStationCardVisible] = useRecoilState(stationCardVisible);
  const [, setStoreId] = useRecoilState(locationStoreId);

  // 매장 선택 핸들러
  const handleStoreSelect = (id: StoreId) => {
    setIsStoreCardVisible(true);
    setIsStationCardVisible(false);
    setStoreId(id);
    onStoreSelect?.();
  };

  // 손으로 줌을 바꾼 뒤 같은 줌 값(16→16, 18→18)으로 다시 골라도 맞추도록, 구역·매장을 고를 때마다(중앙 좌표가 새로 정해질 때) 직접 setZoom
  const [map, setMap] = useState<google.maps.Map | null>(null);
  useEffect(() => {
    map?.setZoom(zoomLevelState);
  }, [map, centerState, zoomLevelState]);

  // 반응형 함수
  const { isMobile } = useDevice();

  // 서버 중심 좌표는 페이지와 무관한 구역 전체 평균이라, 매장이 한쪽에 몰린 구역(인천 등)은 핀이 한쪽으로 쏠림 (#679)
  // → 매장 목록(구역·페이지·정렬)이 바뀌면 그 목록의 핀이 모두 보이도록 범위를 맞춤. 위 setZoom 다음에 실행돼야 함.
  useEffect(() => {
    if (!map || storeList.length === 0) return;
    const bounds = new window.google.maps.LatLngBounds();
    storeList.forEach(store => bounds.extend({ lat: store.latitude, lng: store.longitude }));
    map.fitBounds(bounds, getMapPadding(map.getDiv(), isMobile));
    // 매장이 몰려 있거나 한 곳뿐이면 너무 확대되지 않게 구역 기본 줌(서울 16)까지만
    window.google.maps.event.addListenerOnce(map, 'idle', () => {
      if ((map.getZoom() ?? 0) > MAX_LIST_ZOOM) map.setZoom(MAX_LIST_ZOOM);
    });
    // 화면 크기 변화만으로는 다시 맞추지 않음 (#671: 사용자가 옮긴 위치 유지)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, storeList]);

  // 지도 사이즈
  const containerStyle = {
    width: '100%',
    height: '100%',
  };

  return (
    <MapWrapper $isMobile={isMobile}>
      {isLoaded && <GoogleMap mapContainerStyle={containerStyle} center={adjustedCenter} zoom={zoomLevelState} options={options} onLoad={setMap} onUnmount={() => setMap(null)}>
        {storeList.map((store) => (
          <div key={store.storeId}>
            <MarkerF
              position={{ lat: store.latitude, lng: store.longitude }}
              icon={{
                url: store.isAwarded ? AwardMarkerIcon : MarkerIcon,
                scaledSize: new window.google.maps.Size(22.8, 32.4),
                // scaledSize: new window.google.maps.Size(38, 54), // 원래 사이즈
              }}
              onClick={() => {
                handleStoreSelect(store.storeId);
                setCenterLatAndLng({ lat: store.latitude, lng: store.longitude });
                setZoomLevel(18);
              }}
            />
            <OverlayView
              position={{ lat: store.latitude, lng: store.longitude }}
              mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
            >
              <CafeNameBox {...pressable}
                onClick={() => {
                  handleStoreSelect(store.storeId);
                  setCenterLatAndLng({ lat: store.latitude, lng: store.longitude });
                  setZoomLevel(18);
                }}
              >
                <CafeNameText>{store.storeName}</CafeNameText>
              </CafeNameBox>
            </OverlayView>
          </div>
        ))}
      </GoogleMap>}
    </MapWrapper>
  );
}

export default GoogleMapComponent;

// CSS
const MapWrapper = styled.div<{ $isMobile: boolean }>`
  width: 100vw;
  height: calc(
    100vh - ${({ $isMobile }) => ($isMobile ? '4.375rem - 1.625rem' : '5.625rem - 2.375rem')}
  ); // 100vh-헤더-풋터
  position: absolute;
`;

const CafeNameBox = styled.div`
  padding: 0.25em 0.375em;
  width: 5.5em;
  background: rgba(81, 93, 186, 0.7);
  position: absolute;
  transform: translate(-50%, 10%);
  display: flex;
  justify-content: center;
  align-items: center;
  align-self: stretch;
  cursor: pointer;
`;

const CafeNameText = styled.div`
  color: #fff;
  font-family: 'Pretendard-Bold';
  font-size: 0.75em;
  line-height: normal;
  text-align: center;
  overflow: hidden;
  word-break: break-word;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  // -webkit-line-clamp: 2;
  text-overflow: ellipsis;
`;
