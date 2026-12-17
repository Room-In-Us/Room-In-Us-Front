import { atom } from 'recoil';

// 테마 상세에서 뒤로 와도 검색어·페이지가 유지되도록 Recoil에 보관한다(장르·숙련도 #316과 같은 방식).
// null이면 아직 검색 화면에 들어온 적이 없다는 뜻이다.
export const searchKeywordState = atom<string | null>({
  key: 'searchKeywordState',
  default: null,
});

export const searchPageState = atom<number>({
  key: 'searchPageState',
  default: 1,
});
