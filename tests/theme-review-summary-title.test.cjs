const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.resolve(__dirname, '../src/features/themeDetail/ui/ThemeReview.tsx'), 'utf8');
const block = name => source.match(new RegExp(`const ${name} = styled\\.[\\s\\S]*?\\n\`;`))[0];

test('theme review summary titles stay on one line on mobile (#383)', () => {
  assert.match(block('SummaryTitle'), /white-space: nowrap;/);
  assert.doesNotMatch(block('SummaryCard'), /@media[\s\S]*padding: 0\.25rem 0\.75rem;/);
});
