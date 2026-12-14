const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

test('theme/review detail mobile sections have no 335px min-width that overflows narrow phones (#387)', () => {
  for (const file of [
    'src/features/themeDetail/ui/ThemeInfoSection.tsx',
    'src/features/themeDetail/ui/ThemeOverviewCard.tsx',
    'src/features/reviewDetail/ui/ReviewInfoSection.tsx',
  ]) {
    assert.doesNotMatch(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), /min-width: 20\.9375rem;/, file);
  }
});
