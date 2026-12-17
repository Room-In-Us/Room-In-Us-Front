const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// #448 후기가 많아도 페이지 번호는 한 구간(모바일 5개, 데스크톱 10개)만 보여야 한다.
const file = path.join(__dirname, '../src/shared/utils/dataUtils.ts');
const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
vm.runInThisContext(`(function (module, exports, require) {${code}\n})`)(mod, mod.exports, require);
const { getPageRange } = mod.exports;

test('#448 getPageRange splits pages into blocks around the current page', () => {
  assert.deepEqual(getPageRange(1, 100, 10), { startPage: 1, endPage: 10 });
  assert.deepEqual(getPageRange(10, 100, 10), { startPage: 1, endPage: 10 });
  assert.deepEqual(getPageRange(11, 100, 10), { startPage: 11, endPage: 20 });
  assert.deepEqual(getPageRange(100, 100, 10), { startPage: 91, endPage: 100 });
  assert.deepEqual(getPageRange(7, 10, 5), { startPage: 6, endPage: 10 });
  assert.deepEqual(getPageRange(1, 3, 5), { startPage: 1, endPage: 3 });
});
