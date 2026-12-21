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

test('#570 메인, 목록, 테마 상세, 마이페이지, 프로필 메뉴의 div/svg 버튼도 키보드로 누를 수 있다', () => {
  const cases = [
    ['src/features/main/ui/HeroSection.tsx', /<StyledButton \{\.\.\.pressable\}/],
    ['src/features/main/ui/LocationSection.tsx', /<LocationButton \{\.\.\.pressable\}/],
    ['src/shared/components/ContentCard.tsx', /<ContentWrapper \{\.\.\.pressable\}/],
    ['src/features/level/ui/LevelTabSection.tsx', /<LevelButton key=\{level\}\s*\{\.\.\.pressable\}/],
    ['src/shared/components/filter/SortFilter.tsx', /<FilterContainer \{\.\.\.pressable\}/],
    ['src/shared/components/CustomPagination.tsx', /<PageItem key=\{page\}\s*\{\.\.\.pressable\}/],
    ['src/features/themeDetail/ui/ThemeOverviewCard.tsx', /<InteractionButton \{\.\.\.pressable\}/],
    ['src/features/themeDetail/ui/ThemeInfoSection.tsx', /<StyledCopyIcon \{\.\.\.pressable\}/],
    ['src/pages/myPage/MyPage.tsx', /<NavigatorBox \{\.\.\.pressable\}/],
    ['src/features/mypage/ui/preferences/SurveyTag.tsx', /\{\.\.\.pressable\} tabIndex=\{disabled \? -1 : 0\} aria-pressed/],
    ['src/shared/components/HeaderProfileModal.tsx', /<StyledButtonText \{\.\.\.pressable\} onClick=\{handleLogout\}/],
  ];
  for (const [file, re] of cases) assert.match(read(file), re, file);
  // 닫힌 지역 필터 안으로 Tab이 들어가지 않게
  assert.match(read('src/shared/components/filter/RegionFilter.tsx'), /visibility: \$\{\(\{ \$isVisible \}\) => \(\$isVisible \? "visible" : "hidden"\)\};/);
});
