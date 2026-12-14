const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

const block = (src, name) => src.slice(src.indexOf(`const ${name} = styled`), src.indexOf('`;', src.indexOf(`const ${name} = styled`)));

test('404 글 영역은 모바일에서 부모 폭을 넘지 않는다', () => {
  const b = block(fs.readFileSync('src/pages/NotFoundPage.tsx', 'utf8'), 'TextWrapper');
  assert.doesNotMatch(b, /width: 200%/);
  assert.match(b, /@media \(max-width: 768px\) \{\s*width: 100%;/);
});

test('마이페이지 프로필 영역은 모바일에서 90vw', () => {
  const b = block(fs.readFileSync('src/pages/myPage/MyPage.tsx', 'utf8'), 'InfoWrapper');
  assert.match(b, /@media \(max-width: 768px\) \{\s*width: 90vw;/);
});
