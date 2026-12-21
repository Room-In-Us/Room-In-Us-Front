const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

// 라이브러리 CSS(react-datepicker.css)는 lazy 페이지와 함께 뒤늦게 로드되므로,
// 전역 스타일이 로드 순서와 상관없이 이기도록 .react-datepicker-popper 안쪽으로 한정돼야 한다 (#549).
test('date picker global style is scoped under the popper so it beats the library css', () => {
  const src = read('src/shared/styles/DatePickerGlobalStyle.ts');
  const body = src.slice(src.indexOf('createGlobalStyle`') + 'createGlobalStyle`'.length, src.lastIndexOf('`'));
  assert.match(body.trimStart(), /^\.react-datepicker-popper\s*\{/);
  assert.match(body, /\.react-datepicker__header\s*\{/);
  assert.match(body, /\.react-datepicker__day--disabled/);
});
