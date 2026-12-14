const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('cards show - instead of 0분 when playTime is 0 or missing (#385)', () => {
  for (const file of [
    'src/shared/components/ContentCard.tsx',
    'src/features/location/ui/LocationContentCard.tsx',
    'src/features/mypage/ui/reservations/ReservedCard.tsx',
  ]) {
    const source = read(file);
    assert.match(source, /\{playTime \? `\$\{playTime\}분` : '-'\}/, file);
  }
  assert.match(read('src/features/themeDetail/ui/ThemeInfoSection.tsx'), /playTime: themeData\?\.playTime \? /);
});
