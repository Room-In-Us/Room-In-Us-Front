const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// #429 사파리처럼 점 표기 문자열(yyyy.MM.dd ...)을 Date가 못 읽어도 예약 일시를 읽어야 한다.
const file = path.join(__dirname, '../src/shared/utils/dataUtils.ts');
const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
vm.runInThisContext(`(function (module, exports, require) {${code}\n})`)(mod, mod.exports, require);
const { parseReservedAt } = mod.exports;

test('#429 parseReservedAt reads server dotted dates without native string parsing, ISO stays the same', () => {
  const RealDate = global.Date;
  global.Date = class SafariDate extends RealDate {
    constructor(...args) {
      if (args.length === 1 && typeof args[0] === 'string' && /^\d{4}\./.test(args[0])) super(NaN);
      else super(...args);
    }
  };
  try {
    assert.equal(new Date('2026.12.20 14:00').getTime(), NaN); // 사파리 흉내가 걸렸는지
    assert.equal(parseReservedAt('2026.12.20 14:00').format('YYYY-MM-DD HH:mm'), '2026-12-20 14:00');
    assert.equal(parseReservedAt('2026-11-02T14:35:00').format('YYYY-MM-DD HH:mm'), '2026-11-02 14:35');
  } finally {
    global.Date = RealDate;
  }
});
