const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function loadPressable() {
  const module = { exports: {} };
  class MouseEvent { constructor(type, init) { Object.assign(this, { type }, init); } }
  const js = ts.transpileModule(read('src/shared/utils/pressable.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(js, { module, exports: module.exports, MouseEvent });
  return module.exports.pressable;
}

function press(pressable, key, onInner = false) {
  const clicks = [];
  const el = { dispatchEvent: e => clicks.push(e) };
  let prevented = false;
  pressable.onKeyDown({ key, target: onInner ? {} : el, currentTarget: el, preventDefault: () => { prevented = true; } });
  return { clicks, prevented };
}

test('#502 pressable: Tab으로 닿고 Enter·Space가 클릭이 된다', () => {
  const pressable = loadPressable();
  assert.equal(pressable.role, 'button');
  assert.equal(pressable.tabIndex, 0);
  for (const key of ['Enter', ' ']) {
    const { clicks, prevented } = press(pressable, key);
    assert.equal(clicks.length, 1);
    assert.equal(clicks[0].type, 'click');
    assert.equal(clicks[0].bubbles, true);
    assert.equal(prevented, true); // Space 스크롤 방지
  }
});

test('#502 pressable: 다른 키와 안쪽 버튼에서 올라온 키는 건드리지 않는다', () => {
  const pressable = loadPressable();
  assert.deepEqual(press(pressable, 'Tab'), { clicks: [], prevented: false });
  assert.deepEqual(press(pressable, 'Enter', true), { clicks: [], prevented: false });
});

test('#502 지역 카드는 화면 높이를 넘지 않고, 시트는 헤더 아래, 설문 4단계 줄은 카드 폭을 넘지 않는다', () => {
  assert.match(read('src/features/location/ui/StoreCard.tsx'), /height: 55\.375em;\r?\n\s*max-height: 100%;/);
  assert.match(read('src/features/location/ui/StationCard.tsx'), /@media \(min-width: 769px\) \{\r?\n\s*max-height: 100%;\r?\n\s*overflow-y: auto;/);
  assert.match(read('src/pages/LocationPage.tsx'), /style=\{\{ zIndex: 2990 \}\}\r?\n\s*onClose/); // 헤더 z-index 3000보다 낮게
  assert.match(read('src/features/survey/ui/SurveyPreferenceSection.tsx'), /width: 27\.5em;\r?\n\s*max-width: 100%;/);
});
