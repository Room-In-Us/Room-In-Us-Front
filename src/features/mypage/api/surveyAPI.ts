import { api } from '../../../app/API';
import type {
  MemberPreferenceResponse,
  PatchMemberPreferenceRequest,
  PatchMemberPreferenceResponse,
} from '../../../shared/types/preference';

// 방탈출 성향 조회 api
export const getPreferencesAPI = async (): Promise<MemberPreferenceResponse> => {
  try {
    const response = await api.get<MemberPreferenceResponse>('members/preferences');

    return response.data;
  } catch (error) {
    console.error('성향조회 api 요청 실패: ', error);
    throw error;
  }
};

// 방탈출 성향 작성 api
export const patchPreferencesAPI = async (
  data: PatchMemberPreferenceRequest,
): Promise<PatchMemberPreferenceResponse> => {
  try {
    const response = await api.patch<PatchMemberPreferenceResponse>('members/preferences', data);

    return response.data;
  } catch (error) {
    console.error('성향작성 api 요청 실패: ', error);
    throw error;
  }
};
