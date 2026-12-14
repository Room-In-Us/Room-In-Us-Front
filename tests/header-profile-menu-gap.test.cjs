const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

test('프로필 메뉴 아이콘·글자 간격이 올바른 CSS 값', () => {
  const src = fs.readFileSync('src/shared/components/HeaderProfileModal.tsx', 'utf8');
  const b = src.slice(src.indexOf('const ButtonWrapper = styled'), src.indexOf('`;', src.indexOf('const ButtonWrapper = styled')));
  assert.doesNotMatch(b, /7\.0\.46875rem/);
  assert.match(b, /gap: 0\.46875rem;/);
});
