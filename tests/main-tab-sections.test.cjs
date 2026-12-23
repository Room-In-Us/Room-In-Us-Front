const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
const FILES = ['src/features/main/ui/GenreSection.tsx', 'src/features/main/ui/LevelSection.tsx'];

test('메인 장르·숙련도 탭은 마지막 요청 응답만 반영 (#459)', () => {
  for (const file of FILES) {
    const src = read(file);
    const effect = src.slice(src.indexOf('useEffect(() => {'), src.indexOf('<SectionWrapper'));
    assert.match(effect, /let ignore = false;/, file);
    assert.match(effect, /if \(ignore\) return;\s*setThemeList\(response\.contents\)/, file);
    assert.match(effect, /if \(!ignore\) setIsLoading\(false\);/, file);
    assert.match(effect, /return \(\) => \{\s*ignore = true;\s*\};\s*\}, \[active(Genre|Level)\]\);/, file);
  }
});

test('메인 장르·숙련도 슬라이드는 카드 있는 장만, 탭 바꾸면 첫 장 (#459)', () => {
  for (const file of FILES) {
    const src = read(file);
    assert.match(src, /<StyledSwiper\s+key=\{active(Genre|Level)\}/, file);
    assert.match(src, /\{themeList\.length > 4 && \(\s*<StyledSwiperSlide2>/, file);
  }
});

test('메인 네 섹션은 화면보다 넓어지지 않음 (#459)', () => {
  for (const name of ['LocationSection', 'AwardsSection', 'LevelSection', 'GenreSection']) {
    const src = read(`src/features/main/ui/${name}.tsx`);
    const start = src.indexOf('const SectionWrapper = styled');
    assert.match(src.slice(start, src.indexOf('`;', start)), /@media \(min-width: 1025px\) and \(max-width: 1119px\) \{\s*zoom: 0\.88;/, name);
  }
});

test('404 영역은 min-height·100% 폭 (#459)', () => {
  const src = read('src/pages/NotFoundPage.tsx');
  const start = src.indexOf('const PageWrapper = styled');
  const b = src.slice(start, src.indexOf('`;', start));
  assert.doesNotMatch(b, /100vw/);
  assert.match(b, /min-height: calc\(/);
  assert.doesNotMatch(b, /\n\s+height: calc\(/);
});

test('메인 장르·숙련도 탭은 뒤로 오면(POP) 고른 탭 유지, 새로 들어오면 첫 탭 (#523)', () => {
  for (const [file, T, atom, dflt] of [['src/features/main/ui/GenreSection.tsx', 'Genre', 'mainActiveGenreState', 'SENTIMENTAL'], ['src/features/main/ui/LevelSection.tsx', 'Level', 'mainActiveLevelState', 'BEGINNER']]) {
    const src = read(file);
    assert.match(src, new RegExp(`useRecoilState\\(${atom}\\)`), file);
    assert.match(src, new RegExp(`useState<\\w+>\\(navigationType === 'POP' \\? saved${T} : '${dflt}'\\)`), file);
    assert.match(src, new RegExp(`setSaved${T}\\(active${T}\\);\\s*\\}, \\[active${T}, setSaved${T}\\]\\);`), file);
  }
});

test('좁은 모바일에서 히어로 글자 로고가 헤더 로고와 겹치지 않음 (#523)', () => {
  const src = read('src/features/main/ui/HeroSection.tsx');
  const start = src.indexOf('const StyledTextLogo = styled');
  assert.match(src.slice(start, src.indexOf('`;', start)), /width: 17\.5rem;\s*max-width: calc\(100% - 7\.5rem\);/);
});

test('메인 공포/스릴러 탭은 HORROR·THRILLER를 둘 다 불러 themeId로 중복 제거 (#561)', () => {
  const api = read('src/features/genre/api/genreAPI.ts');
  assert.match(api, /getGenreListAPI\('HORROR'[\s\S]*getGenreListAPI\('THRILLER'/);
  assert.match(api, /merged\.has\(theme\.themeId\)/);
  assert.doesNotMatch(api, /\[horror\.contents\[i\], thriller\.contents\[i\]\]/); // 번갈아 끼우지 않음 (#648)
  assert.match(api, /\(b\.satisfactionLevel \?\? -1\) - \(a\.satisfactionLevel \?\? -1\) \|\| a\.themeName\.localeCompare\(b\.themeName\)/); // 합친 뒤 별점순, 같으면 이름순 (#648)
  assert.match(read('src/features/main/ui/GenreSection.tsx'), /getMainGenreListAPI\(activeGenre, headCount, 8\)/);
});
