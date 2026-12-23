const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('slider labels read 장치 then 자물쇠', () => {
  const src = read('src/features/review/ui/RangeItem.tsx');
  assert.ok(src.indexOf('>장치<') < src.indexOf('>자물쇠<'));
});

// 손잡이 왼쪽 길이 = 장치 몫. 오른쪽으로 갈수록 장치가 커지고 lockRatio는 작아진다 (#643)
test('review write shows 장치:자물쇠 and still saves lockRatio', () => {
  const src = read('src/features/review/ui/ReviewThird.tsx');
  assert.equal(src.match(/\$\{10 - \(review\.lockRatio \?\? 0\)\}:\$\{review\.lockRatio \?\? 0\}/g)?.length, 2);
  assert.equal(src.match(/lockRatio: 10 - Math\.round\(value \/ 10\)/g)?.length, 2);
  assert.equal(src.match(/value=\{\(10 - \(review\.lockRatio \?\? 0\)\) \* 10\}/g)?.length, 2);
});

test('review detail shows 장치:자물쇠', () => {
  const src = read('src/features/reviewDetail/ui/ReviewInfoSection.tsx');
  assert.match(src, /`\$\{10 - lockRatio\}:\$\{lockRatio\}`/);
  assert.match(src, /value=\{\(10 - lockRatio\) \* 10\}/);
});
