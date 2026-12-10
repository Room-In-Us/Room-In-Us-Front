const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const block = (source, name) => source.match(new RegExp(`const ${name} = styled\\.[\\s\\S]*?\\n\`;`))[0];

test('theme overview card stays sticky below the header on desktop only', () => {
  const card = block(read('src/features/themeDetail/ui/ThemeOverviewCard.tsx'), 'ComponentWrapper');
  const [desktop, mobile] = card.split('@media (max-width: 768px)');
  assert.match(desktop, /position: sticky;/);
  assert.match(desktop, /top: 6\.875rem;/);
  assert.match(mobile, /position: static;/);
});

test('sticky card has no overflow ancestor and poster height leaves room for share/like buttons', () => {
  const poster = block(read('src/features/themeDetail/ui/ThemeOverviewCard.tsx'), 'ImageSection');
  assert.match(poster, /height: clamp\(15rem, calc\(100vh - 24rem\), 35\.625rem\);/);
  for (const page of ['src/pages/ThemeDetailPage.tsx', 'src/pages/ReviewDetailPage.tsx']) {
    const source = read(page);
    assert.doesNotMatch(block(source, 'PageWrapper'), /overflow/);
    assert.match(block(source, 'ContentWrapper'), /align-items: flex-start;/);
    assert.doesNotMatch(block(source, 'ContentWrapper'), /overflow/);
  }
  assert.doesNotMatch(block(read('src/widgets/MainLayOut.tsx'), 'MainWrapper'), /overflow/);
});
