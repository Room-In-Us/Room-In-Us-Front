const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

const read = file => fs.readFileSync(file, 'utf8');

// #499 응답을 받기 전에는 「없습니다」 문구 대신 공용 Loading을 보여 준다.
test('search and favorites show Loading before the empty text until the response settles', () => {
  const search = read('src/features/search/ui/SearchSection.tsx');
  assert.match(search, /const isLoading = loadedKeyword !== keyword && themes\.length === 0;/);
  assert.match(search, /\{isLoading \? \(\s*<Loading \/>\s*\) : paginatedThemes\.length === 0 \? \(/);
  assert.match(search, /\{!isLoading && <SubText>/); // 로딩 중에는 (0)을 확정해 보여 주지 않는다.
  assert.equal(search.match(/setLoadedKeyword\(keyword\);/g).length, 3); // 성공·실패·공백 검색어

  const favorites = read('src/features/mypage/ui/favorites/ContentCardSection.tsx');
  assert.match(favorites, /visibleThemeList\.length === 0 && \(settledKey !== requestKey \|\| pendingUnlikes\.current\.size > 0\) \? \(\s*<Loading \/>/);
  assert.equal(favorites.match(/setSettledKey\(requestKey\);/g).length, 2); // 성공·실패
});

// #536 인원을 바꾼 뒤 응답 전·실패 때 옛 1인 가격에 새 인원을 곱해 보여 주지 않는다.
test('favorites price uses the headcount the list was fetched with', () => {
  const favorites = read('src/features/mypage/ui/favorites/ContentCardSection.tsx');
  assert.match(favorites, /setSettledKey\(requestKey\);\s*setListHeadCount\(headCount\);/); // 성공 때만 기준 인원 갱신
  assert.match(favorites, /const waitingHeadCount = listHeadCount !== headCount && settledKey !== requestKey;/);
  assert.match(favorites, /\{waitingHeadCount \|\| visibleThemeList\.length === 0 &&/);
  assert.match(favorites, /items\.price \* listHeadCount : null \}\}\s*headCount=\{listHeadCount\}/);
  assert.doesNotMatch(favorites, /\* headCount\b/);
});
