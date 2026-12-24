const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('#651 성향조사는 로그인해야 들어갈 수 있다', () => {
  assert.match(read('src/app/App.tsx'), /path="\/survey" element=\{memberOnly\(<SurveyPage \/>\)\}/);
});
