const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '../src/pages/LocationPage.tsx'), 'utf8');

test('지역 구역 강조는 열린 카드의 구역(recoil)으로 정함 — 뒤로가기로 돌아와도 유지', () => {
  assert.doesNotMatch(src, /selectedStationIndices/);
  assert.match(src, /\(isStationCardVisible \|\| isStoreCardVisible\) && selectedRegionId === activeRegionId && currentZoneId === station\.zoneId/);
  assert.equal(src.match(/\$isSelected=\{isZoneSelected\(station\)\}/g).length, 2); // PC 목록·모바일 시트
});
