const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('#652 헤더 검색창 X는 검색어도 지우고 접는다', () => {
  assert.match(read('src/shared/components/SearchInput.tsx'), /aria-label="검색어 지우기"[\s\S]*?setKeyword\(''\);\s*setExpanded\(false\);/);
});
