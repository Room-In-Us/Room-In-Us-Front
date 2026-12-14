const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '../src/features/mypage/ui/reviews/ReviewCard.tsx'), 'utf8');
const img = src.match(/const Img = styled\.img`([\s\S]*?)`;/)[1];

test('내가 작성한 후기 포스터는 가로폭이 줄지 않고 세로는 원본 비율', () => {
  assert.match(img, /flex-shrink: 0;/);
  assert.match(img, /width: 10em;/);
  assert.match(img, /height: auto;/);
  assert.doesNotMatch(img, /object-fit: cover/);
});
