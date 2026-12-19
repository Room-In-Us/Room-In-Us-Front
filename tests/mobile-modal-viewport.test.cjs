const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const block = (source, name) => source.match(new RegExp(`const ${name} = styled\\.[\\s\\S]*?\\n\`;`))[0];

test('visit date calendar is pushed back inside the viewport when its trigger is a narrow cell (#481)', () => {
  const source = read('src/features/review/ui/VisitDatePicker.tsx');
  assert.match(source, /popperProps=\{\{ strategy: 'fixed' \}\}/);
  assert.match(source, /popperModifiers=\{\[\{\s*name: 'keepInViewport'/);
  assert.match(source, /Math\.max\(8, Math\.min\(x, document\.documentElement\.clientWidth - rects\.floating\.width - 8\)\)/);
});

test('review write and schedule modals never exceed the viewport height and scroll inside (#481)', () => {
  const review = read('src/features/review/ui/ReviewWriteModal.tsx');
  assert.match(block(review, 'ModalWrapper'), /max-height: 100vh;\s*max-height: 100dvh;/);

  const schedule = read('src/features/schedule/ui/ScheduleModal.tsx');
  assert.match(block(schedule, 'ModalWrapper'), /max-height: 100vh;\s*max-height: 100dvh;/);
  assert.match(block(schedule, 'IndexWrapper'), /overflow-y: auto;/);

  for (const file of [
    'src/pages/ThemeDetailPage.tsx',
    'src/pages/ReviewDetailPage.tsx',
    'src/pages/myPage/ReservationsPage.tsx',
    'src/features/mypage/ui/reviews/ReviewCardSection.tsx',
    'src/features/mypage/ui/reservations/ScheduleSection.tsx',
  ]) {
    assert.match(block(read(file), 'ModalBackdrop'), /height: 100vh;\s*height: 100dvh;/, file);
  }
});
