const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const block = (source, name) => source.match(new RegExp(`const ${name} = styled\\.[\\s\\S]*?\\n\`;`))[0];

test('review textareas reserve bottom space so text never overlaps the char counter (#374)', () => {
  for (const file of ['src/features/review/ui/ReviewFirst.tsx', 'src/features/review/ui/InputBox.tsx']) {
    const source = read(file);
    assert.match(block(source, 'ThoughtInput'), /padding: 0\.625em 0\.875em 2\.25em;/, file);
    assert.match(block(source, 'CharCount'), /position: absolute;/, file);
  }
});
