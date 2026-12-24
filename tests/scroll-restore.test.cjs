const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

// 실제 ScrollToTop을 가짜 React 훅·라우터·window로 돌린다.
function harness() {
  const filename = path.resolve(__dirname, '../src/shared/utils/scrollToTopFunc.ts');
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { fileName: filename, compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
  const refs = [], cleanups = [], listeners = {}, frames = new Map(), scrolls = [];
  let hook = 0, route = { pathname: '/', key: 'default' }, type = 'POP', now = 0, frameId = 0;
  const effect = fn => { const i = hook++; cleanups[i]?.(); cleanups[i] = fn(); };
  const window = {
    scrollY: 0, innerHeight: 900,
    scrollTo(_x, y) { scrolls.push(y); window.scrollY = y; listeners.scroll?.(); },
    addEventListener: (name, fn) => { listeners[name] = fn; },
    removeEventListener: (name, fn) => { if (listeners[name] === fn) delete listeners[name]; },
  };
  const document = { documentElement: { scrollHeight: 900 } };
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module, exports: module.exports, window, document, Map,
    Date: { now: () => now },
    requestAnimationFrame: fn => { frames.set(++frameId, fn); return frameId; }, cancelAnimationFrame: id => { frames.delete(id); },
    require: id => id === 'react'
      ? { useRef: value => (refs[hook] ??= { current: value }, refs[hook++]), useEffect: effect, useLayoutEffect: effect }
      : { useLocation: () => route, useNavigationType: () => type },
  }, { filename });
  const go = (navigationType, pathname, key) => { type = navigationType; route = { pathname, key }; hook = 0; module.exports.default(); };
  go('POP', '/', 'default');
  return {
    window, document, scrolls, listeners, go,
    userScroll(y) { window.scrollY = y; listeners.scroll(); },
    frame(ms = 16) { now += ms; const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn()); },
    pendingFrames: () => frames.size,
  };
}

test('PUSH starts at the top, POP returns to the remembered position once the list is tall enough (#478)', () => {
  const h = harness();
  assert.deepEqual(h.scrolls, [0]);
  h.go('PUSH', '/genre', 'a'); assert.deepEqual(h.scrolls, [0, 0]);
  h.document.documentElement.scrollHeight = 2700; h.userScroll(1200);

  h.go('PUSH', '/theme/9', 'b'); assert.equal(h.window.scrollY, 0);
  h.userScroll(250);

  // 뒤로: 목록을 다시 불러오는 동안은 짧다 → 기다렸다가 길어지면 복원
  h.document.documentElement.scrollHeight = 900; h.window.scrollY = 0;
  h.go('POP', '/genre', 'a'); h.listeners.scroll();
  assert.equal(h.window.scrollY, 0); assert.equal(h.pendingFrames(), 1);
  h.frame(); assert.equal(h.window.scrollY, 0);
  h.document.documentElement.scrollHeight = 2700; h.frame();
  assert.equal(h.window.scrollY, 1200); assert.equal(h.pendingFrames(), 0);

  // 앞으로: 상세에서 보던 위치
  h.go('POP', '/theme/9', 'b'); assert.equal(h.window.scrollY, 250);
  // 같은 주소 REPLACE(탭 state 정리 등)는 올리지 않음
  h.go('REPLACE', '/theme/9', 'c'); assert.equal(h.window.scrollY, 250);
});

test('POP gives up when the list came back shorter, and stops when the user moves first (#478)', () => {
  const h = harness();
  h.go('PUSH', '/genre', 'a'); h.document.documentElement.scrollHeight = 2700; h.userScroll(1200);
  h.go('PUSH', '/theme/9', 'b');

  h.document.documentElement.scrollHeight = 1000; h.window.scrollY = 0;
  h.go('POP', '/genre', 'a');
  for (let i = 0; i < 250; i++) h.frame();
  assert.equal(h.window.scrollY, 0); assert.equal(h.pendingFrames(), 0); assert.equal(h.listeners.wheel, undefined);

  h.go('PUSH', '/theme/9', 'c'); h.go('POP', '/genre', 'a');
  assert.equal(h.pendingFrames(), 1);
  h.listeners.wheel(); h.document.documentElement.scrollHeight = 2700; h.frame();
  assert.equal(h.window.scrollY, 0); assert.equal(h.pendingFrames(), 0);
});

test('#653 같은 주소라도 새로 이동(PUSH)하면 맨 위로 간다 (모바일 메뉴에서 다시 검색)', () => {
  const h = harness();
  h.go('PUSH', '/search', 'a');
  h.document.documentElement.scrollHeight = 2700; h.userScroll(1500);
  h.go('PUSH', '/search', 'b');
  assert.equal(h.window.scrollY, 0);
});
