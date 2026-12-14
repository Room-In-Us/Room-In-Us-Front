const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const block = (source, name) => source.match(new RegExp(`const ${name} = styled\\.[\\s\\S]*?\\n\`;`))[0];

test('review char counter sits below the textarea, not over it, so scrolled text never overlaps (#374)', () => {
  for (const file of ['src/features/review/ui/ReviewFirst.tsx', 'src/features/review/ui/InputBox.tsx']) {
    const source = read(file);
    assert.match(block(source, 'InputWrapper'), /flex-direction: column;/, file);
    assert.match(block(source, 'InputWrapper'), /border: 1px solid/, file);
    assert.match(block(source, 'ThoughtInput'), /flex: 1;/, file);
    assert.doesNotMatch(block(source, 'CharCount'), /position: absolute;/, file);
  }
});
