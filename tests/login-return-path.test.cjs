const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');

// 로그인 안내 → 로그인 → 보던 화면 복귀 (#462)
function load({ pathname = '/theme/7', search = '' } = {}) {
  const store = new Map();
  const sessionStorage = {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key),
  };
  const window = { location: { origin: 'https://roominus.test', pathname, search } };
  const filename = path.join(root, 'src/shared/utils/loginReturnPath.ts');
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, window, sessionStorage, URL }, { filename });
  return { ...module.exports, window, store };
}

test('remembers the current internal path and returns it once after login', () => {
  const m = load({ pathname: '/theme/7/review/21', search: '?page=2' });
  m.rememberLoginReturnPath();
  assert.equal(m.takeLoginReturnPath(), '/theme/7/review/21?page=2');
  assert.equal(m.takeLoginReturnPath(), '/', 'used once');
});

test('only same-site paths are accepted; external, auth and malformed values fall back to home', () => {
  const m = load();
  for (const bad of ['https://evil.test/x', '//evil.test/x', '/\\evil.test/x', '/\t/evil.test', 'javascript:alert(1)', 'theme/7', '/login', '/signup', '/auth/callback?accessToken=x', null, 7]) {
    assert.equal(m.toInternalPath(bad, 'https://roominus.test'), null, String(bad));
    m.store.set('loginReturnPath', bad);
    assert.equal(m.takeLoginReturnPath(), '/', String(bad));
  }
  assert.equal(m.toInternalPath('/mypage/reviews?x=1#top', 'https://roominus.test'), '/mypage/reviews?x=1#top');
  assert.equal(m.toInternalPath('/loginx', 'https://roominus.test'), '/loginx');
});

test('remembering from an auth page clears an older saved path', () => {
  const m = load({ pathname: '/login' });
  m.store.set('loginReturnPath', '/theme/1');
  m.rememberLoginReturnPath();
  assert.equal(m.takeLoginReturnPath(), '/');
});

test('header login and logout drop a return path left from an abandoned login (#539)', () => {
  const m = load();
  m.rememberLoginReturnPath();
  m.clearLoginReturnPath();
  assert.equal(m.takeLoginReturnPath(), '/');
  const header = fs.readFileSync(path.join(root, 'src/shared/components/Header.tsx'), 'utf8');
  assert.match(header, /if \(path === '\/login'\) clearLoginReturnPath\(\)/);
  for (const file of ['Header.tsx', 'HeaderProfileModal.tsx']) {
    const src = fs.readFileSync(path.join(root, 'src/shared/components', file), 'utf8');
    assert.match(src, /invalidateAuthSession\('logout'\);\s*clearLoginReturnPath\(\);/, file);
  }
});
