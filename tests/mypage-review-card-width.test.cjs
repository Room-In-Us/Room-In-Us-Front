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

test('카드 안 본문 영역은 카드 남은 폭을 채운다', () => {
  const src = fs.readFileSync('src/features/mypage/ui/reviews/ReviewCard.tsx', 'utf8');
  const start = src.indexOf('const ItemsBox = styled');
  const b = src.slice(start, src.indexOf('`;', start));
  assert.match(b, /flex: 1;/);
  assert.match(b, /align-self: stretch;/);
  assert.match(b, /min-width: 0;/);
});
