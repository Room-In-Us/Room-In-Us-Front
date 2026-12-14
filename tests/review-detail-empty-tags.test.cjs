const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.resolve(__dirname, '../src/features/reviewDetail/ui/ReviewInfoSection.tsx'), 'utf8');

test('review detail hides the 특이사항 box when the tag list is empty (#384)', () => {
  assert.match(source, /reviewTagList\.length > 0 && \(\s*<SignificantSection/);
});
