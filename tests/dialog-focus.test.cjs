const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

// 가짜 DOM: 버튼 몇 개 든 팝업 하나를 열고 Tab 동작만 본다
function setup() {
  const listeners = new Set();
  const document = {
    activeElement: null,
    addEventListener: (_, fn) => listeners.add(fn),
    removeEventListener: (_, fn) => listeners.delete(fn),
  };
  class HTMLElement {
    constructor(name) { this.name = name; this.isConnected = true; }
    focus() { document.activeElement = this; }
    getClientRects() { return [1]; }
  }
  const opener = new HTMLElement('opener');
  const [a, b, c] = ['닫기', '취소', '확인'].map(n => new HTMLElement(n));
  const dialog = new HTMLElement('dialog');
  dialog.querySelectorAll = () => [a, b, c];
  dialog.contains = el => [dialog, a, b, c].includes(el);
  opener.focus();
  let cleanup;
  const react = {
    useRef: () => ({ current: dialog }),
    useEffect: fn => { cleanup = fn(); },
  };
  const module = { exports: {} };
  const js = ts.transpileModule(read('src/shared/hooks/useDialogFocus.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  vm.runInNewContext(js, { module, exports: module.exports, require: () => react, document, HTMLElement, getComputedStyle: () => ({ visibility: 'visible' }), Array });
  const props = module.exports.default(true);
  const tab = (shiftKey = false) => {
    let prevented = false;
    for (const fn of listeners) fn({ key: 'Tab', shiftKey, preventDefault: () => { prevented = true; } });
    return prevented;
  };
  return { document, opener, a, c, props, tab, close: () => cleanup(), listeners };
}

test('#573 팝업이 열리면 첫 버튼으로 포커스가 가고, Tab은 팝업 안에서만 돈다', () => {
  const s = setup();
  assert.equal(s.props.role, 'dialog');
  assert.equal(s.props['aria-modal'], true);
  assert.equal(s.document.activeElement, s.a);
  s.c.focus();
  assert.equal(s.tab(), true);
  assert.equal(s.document.activeElement, s.a); // 마지막에서 Tab → 처음
  assert.equal(s.tab(true), true);
  assert.equal(s.document.activeElement, s.c); // 처음에서 Shift+Tab → 마지막
  s.opener.focus();
  s.tab();
  assert.equal(s.document.activeElement, s.a); // 밖에 있던 포커스도 팝업으로
});

test('#573 팝업이 닫히면 연 버튼으로 포커스가 돌아간다', () => {
  const s = setup();
  s.close();
  assert.equal(s.document.activeElement, s.opener);
  assert.equal(s.listeners.size, 0);
});

test('#573 공통 팝업, 후기 작성, 일정, 필터 시트, 내 정보, 설문 종료, 후기 공유 팝업에 포커스 훅이 붙어 있다', () => {
  for (const [file, pattern] of [
    ['src/shared/components/PopUpModal.tsx', /<Wrapper \{\.\.\.dialog\}/],
    ['src/shared/components/BottomSheet.tsx', /<Sheet \{\.\.\.dialog\}/],
    ['src/features/review/ui/ReviewWriteModal.tsx', /\{\.\.\.dialog\}/],
    ['src/features/schedule/ui/ScheduleModal.tsx', /\{\.\.\.dialog\}/],
    ['src/features/auth/ui/UserInfoModal.tsx', /<ModalWrapper \{\.\.\.dialog\}>/],
    ['src/features/survey/ui/QuitModal.tsx', /<ModalWrapper \{\.\.\.dialog\}>/],
    ['src/pages/ReviewSharePage.tsx', /<ShareModal \{\.\.\.shareDialog\}/],
  ]) assert.match(read(file), pattern, file);
});
