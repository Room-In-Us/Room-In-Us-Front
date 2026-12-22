const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '../src/features/genre/ui/GenreTabSection.tsx'), 'utf8');

test('#588 메인에서 넘긴 장르가 있는 장부터 장르 탭을 보여 준다', () => {
  assert.match(src, /useRef<ThemeGenre \| null \| undefined>\(location\.state\?\.genre\)/);
  assert.match(src, /initialSlide=\{.*genre === \(initGenreRef\.current \?\? activeGenre\)\) \/ 7\)\)\}/);
});
