import { atom } from 'recoil';
import type { ThemeReservationResponse } from '../../mypage/api/types';

export type ScheduleMode = 'add' | 'edit';

export interface ScheduleModalState {
  isOpen: boolean;
  mode: ScheduleMode;
  reservation: ThemeReservationResponse | null;
}

// 모달 바깥(배경) 클릭 닫기 요청. 저장 안 한 변경이 있으면 모달이 확인창을 먼저 띄운다 (#551)
export const SCHEDULE_CLOSE_REQUEST = 'riu:schedule-close-request';
export const requestScheduleClose = () => document.dispatchEvent(new Event(SCHEDULE_CLOSE_REQUEST));

// 모달 상태
export const scheduleModalState = atom<ScheduleModalState>({
  key: 'scheduleModalState',
  default: { isOpen: false, mode: 'add', reservation: null },
});

// 일정 관리 섹션 상태
export const scheduleSectionState = atom<string>({
  key: 'scheduleSectionState',
  default: 'first',
});
