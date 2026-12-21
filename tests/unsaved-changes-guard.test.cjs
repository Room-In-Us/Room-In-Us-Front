const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (relative) => fs.readFileSync(path.resolve(__dirname, '..', relative), 'utf8');

test('guard hook covers in-app navigation, browser back, reload and its own ESC (#551)', () => {
  const hook = read('src/shared/hooks/useUnsavedChangesGuard.ts');
  // BrowserRouter라 useBlocker가 없다 → navigator를 감싼다
  assert.match(hook, /UNSAFE_NavigationContext/);
  assert.match(hook, /navigator\.push = guarded\(push\)/);
  assert.match(hook, /navigator\.go = guarded\(go\)/);
  // 뒤로 가기: 기록 한 칸을 더 쌓았다가 popstate에서 확인
  assert.match(hook, /window\.history\.pushState\(window\.history\.state/);
  assert.match(hook, /addEventListener\('popstate', handlePopState\)/);
  // 새로고침·탭 닫기
  assert.match(hook, /addEventListener\('beforeunload', handleBeforeUnload\)/);
  // 확인창의 ESC는 확인창만 닫는다
  assert.match(hook, /event\.stopImmediatePropagation\(\);\s+event\.preventDefault\(\);\s+stay\(\);/);
  // 바뀐 게 없으면 묻지 않는다
  assert.match(hook, /if \(!dirtyRef\.current \|\| bypass\.current\) \{\s+action\(\);/);
});

test('confirm popup uses the PopUpModal wording (#551)', () => {
  const popup = read('src/shared/components/UnsavedChangesPopUp.tsx');
  assert.match(popup, /message="저장하지 않고 나갈까요\?"/);
  assert.match(popup, /subMessage="입력한 내용이 사라져요"/);
  assert.match(popup, /confirmText="나가기"/);
  assert.match(popup, /cancelText="계속 작성"/);
});

test('every edit screen asks before leaving unsaved changes (#551)', () => {
  const files = [
    'src/pages/myPage/PreferencesPage.tsx',
    'src/features/review/ui/ReviewWriteModal.tsx',
    'src/features/schedule/ui/ScheduleModal.tsx',
    'src/pages/myPage/MyPage.tsx',
  ];
  for (const file of files) {
    const source = read(file);
    assert.match(source, /useUnsavedChangesGuard\(/, file);
    assert.match(source, /<UnsavedChangesPopUp guard=\{guard\} \/>/, file);
  }
  // 닫기 X는 확인을 거친다
  assert.match(read('src/features/review/ui/ReviewWriteModal.tsx'), /guard\.request\(handleClose\)/);
  const schedule = read('src/features/schedule/ui/ScheduleModal.tsx');
  assert.match(schedule, /<CloseBtn \{\.\.\.pressable\} aria-label="닫기" onClick=\{\(\) => guard\.request\(handleClose\)\} \/>/);
  assert.match(schedule, /guard\.request\(handleClose\)/);
  // 배경 클릭도 같은 요청으로 모인다
  for (const file of ['src/pages/ThemeDetailPage.tsx', 'src/pages/ReviewDetailPage.tsx', 'src/features/mypage/ui/reservations/ScheduleSection.tsx']) {
    assert.match(read(file), /scheduleBackdropClose = useBackdropClose\(requestScheduleClose\)/, file);
  }
  // 저장 뒤에는 확인 없이 나간다
  assert.match(read('src/pages/myPage/PreferencesPage.tsx'), /await guard\.release\(\);\s+navigate\('\/mypage'\);/);
  // 후기 완료 화면은 이미 저장된 상태
  assert.match(read('src/features/review/ui/ReviewWriteModal.tsx'), /reviewSection !== 'last'/);
});

test('back → 나가기 with no earlier in-app page goes to /mypage instead of staying (#559)', () => {
  const hook = read('src/shared/hooks/useUnsavedChangesGuard.ts');
  assert.match(hook, /window\.history\.state\?\.idx \?\? 0\) === 0\) navigator\.replace\('\/mypage'\)/);
  assert.match(hook, /else window\.history\.back\(\)/);
});
