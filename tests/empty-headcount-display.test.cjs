const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

test('추천 인원 수 값이 없으면 「-」만 표시', () => {
  const src = fs.readFileSync('src/features/reviewDetail/ui/ReviewInfoSection.tsx', 'utf8');
  assert.doesNotMatch(src, /\?\? '-'\}인/);
  assert.match(src, /mapReviewRecommendedHeadcount\(reviewData\.minRecommendedHeadcount, reviewData\.maxRecommendedHeadcount\)\.replace\('명', '인'\)/);
});

test('후기 카드 플레이 인원 값이 없으면 「-」만 표시', () => {
  const src = fs.readFileSync('src/features/themeDetail/ui/ThemeReview.tsx', 'utf8');
  assert.doesNotMatch(src, /[^$]\{data\.headcount\}인/);
  assert.match(src, /data\.headcount != null \? `\$\{data\.headcount\}인` : '-'/);
});
