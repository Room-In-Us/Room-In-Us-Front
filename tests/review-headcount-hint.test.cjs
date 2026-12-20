const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// #490 후기 추천 인원 선택기의 6은 「6+」이므로 후기 화면에서는 「N명 이상」으로 표기한다.
const file = path.join(__dirname, '../src/shared/utils/dataUtils.ts');
const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
vm.runInThisContext(`(function (module, exports, require) {${code}\n})`)(mod, mod.exports, require);
const { mapRecommendedHeadcount, mapReviewRecommendedHeadcount } = mod.exports;

test('#490 후기 추천 인원 6(6+)은 「N명 이상」', () => {
  assert.equal(mapReviewRecommendedHeadcount(6, 6), '6명 이상');
  assert.equal(mapReviewRecommendedHeadcount(2, 6), '2명 이상');
  assert.equal(mapReviewRecommendedHeadcount(2, 5), '2~5명');
  assert.equal(mapReviewRecommendedHeadcount(4, 4), '4명');
  assert.equal(mapReviewRecommendedHeadcount(null, null), '-');
  assert.equal(mapReviewRecommendedHeadcount(2, 6).replace('명', '인'), '2인 이상');
});

test('#490 테마 추천 인원(어드민 입력)은 6을 그대로 표기', () => {
  assert.equal(mapRecommendedHeadcount(2, 6), '2~6명');
  assert.equal(mapRecommendedHeadcount(6, 6), '6명');
});
