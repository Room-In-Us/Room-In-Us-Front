const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.resolve(__dirname, '../src/shared/components/BottomSheet.tsx'), 'utf8');

test('open mobile bottom sheet locks background scroll and covers the header (#386)', () => {
  const openBranch = source.match(/if \(isOpen && isMobile\) \{([\s\S]*?)\}/)[1];
  assert.match(openBranch, /overflowY = 'hidden'/);
  assert.doesNotMatch(openBranch, /overflowY = 'auto'/);
  const overlay = source.match(/const Overlay = styled\.div`([\s\S]*?)`;/)[1];
  assert.ok(Number(overlay.match(/z-index: (\d+);/)[1]) > 3000);
});

test('filter sheet renders into body so it escapes the location sheet stacking context (#515)', () => {
  assert.match(source, /return createPortal\(\s*<Overlay/);
  assert.match(source, /document\.body\s*\);/);
});
