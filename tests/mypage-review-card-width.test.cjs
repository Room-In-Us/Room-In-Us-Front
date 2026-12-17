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

test('띄어쓰기 없이 긴 후기 본문·매장명·테마명은 카드 안에서 줄바꿈된다 (#479)', () => {
  const src = fs.readFileSync('src/features/mypage/ui/reviews/ReviewCard.tsx', 'utf8');
  for (const name of ['ReviewDetail', 'RoomLocation', 'RoomTitle']) {
    const start = src.indexOf(`const ${name} = styled`);
    assert.match(src.slice(start, src.indexOf('`;', start)), /overflow-wrap: anywhere;/, name);
  }
  const detail = src.slice(src.indexOf('const ReviewDetail = styled'));
  assert.match(detail.slice(0, detail.indexOf('`;')), /white-space: pre-line;/);
});

test('후기 상세 항목별 코멘트는 줄바꿈을 유지한다 (#479)', () => {
  const src = fs.readFileSync('src/features/reviewDetail/ui/StarRatingSection.tsx', 'utf8');
  const start = src.indexOf('const Description = styled');
  const b = src.slice(start, src.indexOf('`;', start));
  assert.match(b, /white-space: pre-line;/);
  assert.match(b, /overflow-wrap: anywhere;/);
});
