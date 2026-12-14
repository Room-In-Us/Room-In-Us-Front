const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '../src/pages/LocationPage.tsx'), 'utf8');

test('라이브러리 본문 드래그를 끄고(목록 터치 스크롤을 막음) 직접 제스처를 연결한다', () => {
  assert.match(src, /<Sheet\.Content disableDrag ref=\{setSheetContentEl\}>/);
  assert.match(src, /addEventListener\('touchmove', onMove, \{ passive: false \}\)/);
});

test('덜 열렸거나 목록 맨 위에서 아래로 당기면 시트, 아니면 목록 스크롤', () => {
  assert.match(src, /mode = !isFullyOpen \|\| pullingDownAtTop \? 'sheet' : 'scroll'/);
  assert.match(src, /scroller\.scrollTop <= 0/);
});
