const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('#665 예약 달력은 오늘 날짜를 파란 동그라미로 표시', () => {
  const src = read('src/features/mypage/ui/reservations/CalendarSection.tsx');
  assert.match(src, /\$isToday=\{isToday\(cloneDay\)\}/);
  assert.match(src, /aria-current=\{isToday\(cloneDay\) \? 'date'/);
  assert.match(src, /border-radius: 50%/);
  assert.match(src, /\$isToday \}\) => \(\$isToday \? 'var\(--RIU_Primary-100/);
});
