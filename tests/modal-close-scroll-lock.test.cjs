const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (relative) => fs.readFileSync(path.resolve(__dirname, '..', relative), 'utf8');

test('schedule modal closes when its screen is left, and on ESC or backdrop click (#501)', () => {
  const close = /prev\.isOpen \? \{ \.\.\.prev, isOpen: false \} : prev/;
  for (const file of ['src/pages/ThemeDetailPage.tsx', 'src/pages/ReviewDetailPage.tsx', 'src/pages/myPage/ReservationsPage.tsx']) {
    assert.match(read(file), close, `${file} closes the schedule modal on unmount`);
  }
  for (const file of ['src/pages/ThemeDetailPage.tsx', 'src/pages/ReviewDetailPage.tsx', 'src/features/mypage/ui/reservations/ScheduleSection.tsx']) {
    const source = read(file);
    // 배경 클릭은 모달이 저장 안 한 변경을 확인한 뒤 닫는다 (#551)
    assert.match(source, /scheduleBackdropClose = useBackdropClose\(requestScheduleClose\)/, file);
    assert.match(source, /<ModalBackdrop \{\.\.\.scheduleBackdropClose\}>/, file);
  }
  const modal = read('src/features/schedule/ui/ScheduleModal.tsx');
  assert.match(modal, /event\.key === 'Escape'/);
  assert.match(modal, /useBodyScrollLock\(\)/);
});

test('backdrop closes only when pressed and released on it, and ESC closes the open calendar first (#512)', () => {
  const hook = read('src/shared/hooks/useBackdropClose.ts');
  assert.match(hook, /onMouseDown: .*pressedOnBackdrop\.current = e\.target === e\.currentTarget/);
  assert.match(hook, /if \(pressedOnBackdrop\.current && e\.target === e\.currentTarget\) onClose\(\)/);
  for (const file of ['src/pages/ThemeDetailPage.tsx', 'src/pages/ReviewDetailPage.tsx']) {
    assert.match(read(file), /<ModalBackdrop \{\.\.\.floatingBackdropClose\}>/, file);
  }
  const picker = read('src/features/review/ui/VisitDatePicker.tsx');
  assert.match(picker, /if \(!isOpen\) return;/);
  assert.match(picker, /event\.stopPropagation\(\);\s+handleClose\(\);/);
  assert.match(picker, /window\.addEventListener\('keydown', handleKeyDown, true\)/);
});

test('review write modal and header menu lock background scroll without new close paths (#501)', () => {
  const review = read('src/features/review/ui/ReviewWriteModal.tsx');
  assert.match(review, /useBodyScrollLock\(\)/);
  assert.doesNotMatch(review, /'Escape'|ModalBackdrop onClick/);
  assert.match(read('src/shared/components/Header.tsx'), /useBodyScrollLock\(isVisibleMenu\)/);
  assert.match(read('src/shared/styles/ReviewStyles.ts'), /overscroll-behavior: contain/);
  const lock = read('src/shared/hooks/useBodyScrollLock.ts');
  assert.match(lock, /overflowY = 'hidden'/);
  assert.match(lock, /overflowY = previous/);
});

test('heart hover styles apply only on devices that can hover (#501)', () => {
  for (const file of ['src/features/themeDetail/ui/ThemeOverviewCard.tsx', 'src/shared/components/ContentCard.tsx']) {
    const source = read(file);
    assert.match(source, /@media \(hover: hover\) \{\s+&:hover \.default \{\s+opacity: 0;\s+\}\s+&:hover \.hover \{\s+opacity: 1;/, file);
    assert.equal(source.match(/&:hover \.(default|hover)/g).length, 2, file);
  }
});

test('#585 주소가 바뀌면(뒤로가기 포함) 햄버거 메뉴도 닫혀 스크롤 잠금이 풀린다', () => {
  const header = read('src/shared/components/Header.tsx');
  assert.match(header, /useEffect\(\(\) => \{\s*setIsVisibleProfile\(false\);\s*setIsVisibleMenu\(false\);\s*\}, \[location\.pathname\]\);/);
});
