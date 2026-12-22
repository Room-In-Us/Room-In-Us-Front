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

// #611 숙련도·장르 목록·지역 매장 카드는 응답 전 (0)을 보이지 않고, 메인 탭은 실패 시 이전 카드를 비운다.
test('level/genre lists and store card hide the count until loaded, main tabs clear on failure', () => {
  for (const file of ['src/features/level/ui/LevelContentSection.tsx', 'src/features/genre/ui/GenreContentSection.tsx']) {
    assert.match(read(file), /\{!isLoading && <SubText>\t&#40;\{themeList\.length\}&#41;<\/SubText>\}/, file);
  }
  const store = read('src/features/location/ui/StoreCard.tsx');
  assert.match(store, /const isThemeListLoaded = storeId !== null && themeList\.storeId === storeId;/);
  assert.match(store, /테마 목록\{isThemeListLoaded && <> &#40;\{visibleThemeList\.length\}&#41;<\/>\}/);
  for (const file of ['src/features/main/ui/LevelSection.tsx', 'src/features/main/ui/GenreSection.tsx']) {
    assert.match(read(file), /catch \(error\) \{[^}]*if \(!ignore\) setThemeList\(\[\]\);/, file);
  }
});
