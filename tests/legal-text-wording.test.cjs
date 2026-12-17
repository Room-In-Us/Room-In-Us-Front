const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

const terms = fs.readFileSync('src/pages/TermsPage.tsx', 'utf8');
const privacy = fs.readFileSync('src/pages/PrivacyPage.tsx', 'utf8');

test('약관·개인정보 처리방침에 「회사」 뒤 조사 오류와 남은 「팀」이 없음 (#458)', () => {
  for (const src of [terms, privacy]) {
    assert.doesNotMatch(src, /회사[”"]?\)?(이|을|과|은|이나|이라)[\s,.]/);
    assert.doesNotMatch(src, /팀(이|과|은|을|의)\s/);
  }
  assert.doesNotMatch(terms, /용어의 정리|영리 도는/);
});

test('개인정보 처리방침 표기·조항 번호·목록 안 가로줄 (#458)', () => {
  assert.doesNotMatch(privacy, /제1항 제4조/);
  assert.doesNotMatch(privacy, /회사는 권리 행사를 아래의 부서에/);
  assert.doesNotMatch(privacy, /^[ \t]+---/m);
  for (const f of ['src/pages/TermsPage.tsx', 'src/shared/components/Footer.tsx', 'src/shared/components/Header.tsx', 'src/shared/seo/seoConfig.ts']) {
    assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /개인정보처리방침/, f);
  }
});
