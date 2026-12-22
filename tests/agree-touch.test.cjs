const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '../src/features/auth/ui/AgreeSection.tsx'), 'utf8');

test('#579 약관 「전체 동의」「마케팅」 글자를 눌러도 체크된다', () => {
  assert.match(src, /<Text style=\{\{ cursor: 'pointer' \}\} onClick=\{\(\) => handleAgree\("all"\)\}>전체 동의<\/Text>/);
  assert.match(src, /onClick=\{\(\) => handleAgree\("marketing"\)\}><Option>&#91;선택&#93;<\/Option> 마케팅 수신 동의/);
});

test('#579 모바일 체크칸은 보이는 크기 그대로 누르는 영역만 넓힌다', () => {
  const box = src.slice(src.indexOf('const StyledCheckkBox'), src.indexOf('const Text'));
  assert.match(box, /width: 1\.3333em;/);
  assert.match(box, /@media \(max-width: 768px\) \{[\s\S]*position: relative;[\s\S]*&::after \{[\s\S]*inset: -5px -7px -5px -12px;/);
});
