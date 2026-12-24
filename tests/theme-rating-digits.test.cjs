const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('#654 테마 상세 평균 별점은 카드처럼 소수 둘째 자리', () => {
  assert.match(read('src/features/themeDetail/ui/ThemeReviewSection.tsx'), /displayedSatisfactionAvg\.toFixed\(2\)\}\/5/);
  assert.match(read('src/shared/utils/dataUtils.ts'), /satisfaction\.toFixed\(2\)/);
});
