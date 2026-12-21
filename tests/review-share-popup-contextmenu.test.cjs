const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (relative) => fs.readFileSync(path.resolve(__dirname, '..', relative), 'utf8');

test('share popup puts three buttons on one row with distinct download/copy icons (#562)', () => {
  const page = read('src/pages/ReviewSharePage.tsx');
  assert.match(page, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(page, /word-break: keep-all/);
  assert.match(page, /StyledDownloadIcon = styled\(DownloadIcon\)/);
  assert.match(page, /StyledCopyIcon = styled\(CopyIcon\)/);
  assert.doesNotMatch(page, /StyledDownloadIcon = styled\(CopyIcon\)/);
});

test('preview gets an invisible PNG overlay outside the exported node, rebuilt on template/photo change (#562)', () => {
  const page = read('src/pages/ReviewSharePage.tsx');
  assert.match(page, /event\.pointerType === 'mouse'\) setWantsContextImage\(true\)/);
  assert.match(page, /\[wantsContextImage, exportContext, displayData\]/);
  assert.match(page, /URL\.revokeObjectURL\(objectUrl\)/);
  // 겹친 이미지는 내보내기 대상(RecordCanvas) 밖에 있어야 PNG에 중복으로 들어가지 않는다.
  const frame = page.split('<PreviewFrame')[1].split('</PreviewFrame>')[0];
  assert.ok(frame.indexOf('</RecordCanvas>') < frame.indexOf('<ContextImage'));
});
