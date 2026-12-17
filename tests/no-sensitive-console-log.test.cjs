const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

// #460 axios 응답 객체·요청 값을 console.log로 찍으면 Authorization 토큰·이메일·가입 code가 콘솔에 남는다.
// 디버그 로그가 다시 들어오지 않게 src의 console.log/info/debug를 막는다. 에러 원인용 console.error/warn은 허용.
const src = path.resolve(__dirname, '..', 'src');
const files = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const full = path.join(dir, entry.name);
  return entry.isDirectory() ? files(full) : /\.(ts|tsx|js|jsx)$/.test(entry.name) ? [full] : [];
});

test('#460 src has no console.log/info/debug calls (only commented-out ones)', () => {
  const found = files(src).flatMap(file => fs.readFileSync(file, 'utf8').split(/\r?\n/)
    .map((line, i) => ({ line, at: `${path.relative(src, file)}:${i + 1}` }))
    .filter(({ line }) => /\bconsole\.(log|info|debug)\s*\(/.test(line) && !/^\s*\/\//.test(line))
    .map(({ at }) => at));
  assert.deepEqual(found, []);
});

test('#460 member, like and signup code paths never print tokens, emails or signup codes', () => {
  for (const file of ['features/auth/api/memberAPI.ts', 'features/like/api/themeLikeAPI.ts', 'features/auth/ui/AgreeSection.tsx']) {
    const text = fs.readFileSync(path.join(src, file), 'utf8');
    assert.doesNotMatch(text, /console\.\w+\([^)]*\b(response|payload|accessToken|email)\b[^)]*\)/, file);
  }
});
