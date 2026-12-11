import axios from "axios";

import { api } from "../../../app/API";
import type { MemberPreferenceResponse } from "../../../shared/types/preference";
import type { MemberIdPathParam, MemberInfoResponse } from "./types";

// 내 정보 조회 api
export const getMemberInfoAPI = async (): Promise<MemberInfoResponse> => {
  try {
    const response = await api.get<MemberInfoResponse>('members');
    console.log('내 정보 조회 api 요청 성공:', response);

    return response.data;
  } catch (error) {
    // 비로그인 상태의 세션 확인 실패(400·401)는 정상 흐름이라 콘솔 에러로 남기지 않는다.
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status !== 400 && status !== 401) console.error('내 정보 조회 api 요청 실패:', error);
    throw error;
  }
};

// 유저 정보 조회 api
export const getUserInfoAPI = async (
  memberId: MemberIdPathParam,
): Promise<MemberPreferenceResponse> => {
  try {
    const response = await api.get<MemberPreferenceResponse>(`members/${memberId}/preferences`);
    console.log('유저 정보 조회 api 요청 성공:', response);

    return response.data;
  } catch (error) {
    console.error('유저 정보 조회 api 요청 실패:', error);
    throw error;
  }
};
