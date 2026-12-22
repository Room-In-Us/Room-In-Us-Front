const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');

const mod = import('../server/sitemap.mjs');
const sitemapPath = path.resolve(__dirname, '../public/sitemap.xml');
const options = { sitemapPath, apiBaseUrl: 'https://api.example.test/api/v1', siteUrl: 'https://roominus.test' };

function fakeResponse() {
  return {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(body) { this.body = body; },
  };
}

test('#591 sitemap에 공개 테마 목록의 상세 주소를 페이지를 넘겨 가며 모두 붙인다', async context => {
  const { buildSitemap } = await mod;
  const calls = [];
  context.mock.method(globalThis, 'fetch', async url => {
    calls.push(url.href);
    const page = url.searchParams.get('page');
    return Response.json(page === '1'
      ? { contents: [{ themeId: 92 }, { themeId: 93 }], hasNextPage: true }
      : { contents: [{ themeId: 93 }, { themeId: 1533 }], hasNextPage: false });
  });

  const { body, complete } = await buildSitemap(options);
  assert.equal(complete, true);
  assert.deepEqual(calls, [
    'https://api.example.test/api/v1/themes?page=1&size=500',
    'https://api.example.test/api/v1/themes?page=2&size=500',
  ]);
  assert.match(body, /<loc>https:\/\/roominus.kr\/location<\/loc>/);
  assert.deepEqual(body.match(/roominus\.test\/theme\/\d+/g), ['roominus.test/theme/92', 'roominus.test/theme/93', 'roominus.test/theme/1533']);
  assert.match(body, /<\/url>\n<\/urlset>\s*$/);
});

test('#591 테마 목록을 못 받으면 정적 sitemap을 그대로 준다', async context => {
  const { buildSitemap } = await mod;
  context.mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
  context.mock.method(console, 'error', () => {});
  const { body, complete } = await buildSitemap(options);
  assert.equal(complete, false);
  assert.doesNotMatch(body, /\/theme\//);
  assert.match(body, /<loc>https:\/\/roominus.kr\/<\/loc>/);
});

test('#591 sitemap 응답은 XML 형식이고, 받은 목록은 담아 두고 다시 쓴다', async context => {
  const { handleSitemapRequest } = await mod;
  const fetch = context.mock.method(globalThis, 'fetch', async () => Response.json({ contents: [{ themeId: 7 }], hasNextPage: false }));
  const first = fakeResponse();
  await handleSitemapRequest({ method: 'GET' }, first, options);
  assert.equal(first.statusCode, 200);
  assert.equal(first.headers['Content-Type'], 'application/xml; charset=utf-8');
  assert.equal(first.headers['Content-Length'], Buffer.byteLength(first.body));
  assert.match(first.body, /roominus\.test\/theme\/7</);

  const second = fakeResponse();
  await handleSitemapRequest({ method: 'HEAD' }, second, options);
  assert.equal(second.body, undefined);
  assert.equal(second.headers['Content-Length'], first.headers['Content-Length']);
  assert.equal(fetch.mock.callCount(), 1);
});
