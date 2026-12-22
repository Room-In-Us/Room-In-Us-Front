const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('#600 앱 안에서 후기 상세로 들어와도 탭 제목을 테마 이름으로 바꾼다', () => {
  const src = read('src/pages/ReviewDetailPage.tsx');
  const fetchBlock = src.slice(src.indexOf('const detailRes = await getThemeDetailAPI'), src.indexOf('} catch (err)', src.indexOf('const detailRes = await getThemeDetailAPI')));
  assert.match(fetchBlock, /if \(!isCurrent\(\)\) return;[\s\S]*if \(detailRes\.themeName\) document\.title = detailRes\.themeName;/);
  assert.match(read('src/pages/ThemeDetailPage.tsx'), /if \(detailRes\.themeName\) document\.title = detailRes\.themeName;/);
});
