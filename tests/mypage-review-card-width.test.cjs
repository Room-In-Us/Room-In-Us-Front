const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

test('내 후기 카드 목록은 카드를 목록 폭에 맞춰 늘린다', () => {
  const src = fs.readFileSync('src/features/mypage/ui/reviews/ReviewCardSection.tsx', 'utf8');
  const start = src.indexOf('const Wrapper = styled');
  const b = src.slice(start, src.indexOf('`;', start));
  assert.match(b, /align-items: stretch;/);
  assert.doesNotMatch(b, /align-items: center;/);
});
