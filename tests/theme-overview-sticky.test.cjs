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

test('poster has an explicit desktop width matching its height so it never collapses to 0 (#369)', () => {
  const poster = block(read('src/features/themeDetail/ui/ThemeOverviewCard.tsx'), 'ImageSection');
  const [desktop, mobile] = poster.split('@media (max-width: 768px)');
  assert.match(desktop, /width: clamp\(10rem, calc\(\(100vh - 24rem\) \* 2 \/ 3\), 23\.75rem\);/);
  assert.match(desktop, /flex-shrink: 0;/);
  assert.match(mobile, /width: 9\.375rem;/);
});

test('poster always layers the default thumbnail underneath so a hanging image host never leaves it blank (#369)', () => {
  const poster = block(read('src/features/themeDetail/ui/ThemeOverviewCard.tsx'), 'ImageSection');
  assert.match(poster, /background-image: \$\{props => \(props\.imgUrl \? `url\("\$\{props\.imgUrl\}"\), ` : ''\)\}url\("\$\{ThumbnailImg\}"\);/);
});
