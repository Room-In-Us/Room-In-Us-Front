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
    assert.match(read(file), /<ModalBackdrop onClick=\{\(e\) => \{ if \(e\.target === e\.currentTarget\) setScheduleWriteModal/, file);
  }
  const modal = read('src/features/schedule/ui/ScheduleModal.tsx');
  assert.match(modal, /event\.key === 'Escape'/);
  assert.match(modal, /useBodyScrollLock\(\)/);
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
