const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = relative => fs.readFileSync(path.join(__dirname, '..', relative), 'utf8');

test('review write/edit stays closed until theme detail arrives, so a late response cannot wipe the draft (#537)', () => {
  for (const file of ['src/pages/ThemeDetailPage.tsx', 'src/pages/ReviewDetailPage.tsx']) {
    assert.match(read(file), /if \(themeDetail\.themeId == null\) return;[\s\S]{0,700}?setReviewWriteModal\(true\);/, file);
  }
  assert.match(read('src/pages/ReviewDetailPage.tsx'), /onEdit=\{themeDetail\.themeId != null \? handleEditReview : undefined\}/);
  assert.match(read('src/features/themeDetail/ui/ThemeReviewSection.tsx'), /if \(isLoggedIn && themeId != null\) setModal\(true\);/);
});
