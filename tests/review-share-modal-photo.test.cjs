const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (relative) => fs.readFileSync(path.resolve(__dirname, '..', relative), 'utf8');

test('review share modal closes on ESC, locks background scroll, re-picks the same photo (#538)', () => {
  const page = read('src/pages/ReviewSharePage.tsx');
  assert.match(page, /useBodyScrollLock\(isShareModalOpen\)/);
  assert.match(page, /event\.key === 'Escape'\) handleEscape\.current\(\)/);
  assert.match(page, /handleEscape\.current = handleCloseShareModal/);
  assert.match(page, /event\.target\.value = ''/);
  assert.match(page, /if \(!uploadedImage \|\| backgroundMode === 'upload'\) return;\s*event\.preventDefault\(\);[^\n]*\n\s*setBackgroundMode\('upload'\);/);
});

test('size limit applies only to remote images, not photos picked on the device (#538)', () => {
  const lib = read('src/features/review/lib/reviewShareImage.ts');
  assert.match(lib, /blob\.size > MAX_IMAGE_BYTES && !candidate\.startsWith\('blob:'\)/);
});
