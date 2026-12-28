const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.resolve(__dirname, '..', 'src/features/review/ui/EscapeTimePicker.tsx'), 'utf8');
const block = name => source.match(new RegExp(`const ${name} = styled\\.[\\s\\S]*?\\n\`;`))[0];

test('time input shows the 0 placeholder at rest but hides it while focused so it never overlaps the caret (#676)', () => {
  const input = block('TimeInput');
  assert.match(input, /&::placeholder \{\s*color: inherit;\s*opacity: 1;\s*\}/);
  assert.match(input, /&:focus::placeholder \{\s*color: transparent;\s*\}/);
  assert.match(source, /placeholder="0"[\s\S]*placeholder="0"/);
});
