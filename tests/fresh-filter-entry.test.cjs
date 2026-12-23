const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('숙련도·장르 목록은 새로 들어오면 필터 초기화, 뒤로 오면(POP) 유지 (#623)', () => {
  const hook = read('src/shared/components/filter/useFreshFilterOnEntry.ts');
  assert.match(hook, /useState\(navigationType === 'POP'\)/);
  assert.match(hook, /Object\.values\(filters\)\.forEach\(reset\)/);
  for (const [page, atom, section] of [['LevelPage', 'levelFilterState', 'LevelContentSection'], ['GenrePage', 'genreFilterState', 'GenreContentSection']]) {
    const src = read(`src/pages/${page}.tsx`);
    assert.match(src, new RegExp(`useFreshFilterOnEntry\\(${atom}\\)`));
    assert.match(src, new RegExp(`filterReady && <${section} />`));
  }
});
