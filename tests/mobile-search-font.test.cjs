const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('#661 모바일 검색창은 글자 16px을 두고 0.75배로 줄여 보인다', () => {
  const src = read('src/shared/components/SearchInput.tsx');
  assert.match(src, /font-size: 16px;[\s\S]*?transform: scale\(0\.75\);/);
  assert.match(src, /calc\(100% \/ 0\.75\)/);
  assert.match(src, /<InputBox \$expanded=\{expanded\}>\s*<StyledInput/);
});
