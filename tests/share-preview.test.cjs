const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const handler = import('../server/sharePreview.mjs');
const indexPath = path.resolve(__dirname, '../index.html');
const options = { indexPath, apiBaseUrl: 'https://api.example.test/api/v1', siteUrl: 'https://roominus.test' };

async function requestPreview(pathname, { method = 'GET', ...overrides } = {}) {
  const { handleSharePreviewRequest } = await handler;
  const response = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(body) { this.body = body; },
  };
  const handled = await handleSharePreviewRequest({ method }, response, { ...options, pathname, ...overrides });
  return { handled, ...response };
}

function readMeta(html, key) {
  assert.equal(html.split(`="${key}"`).length, 2, `expected exactly one ${key}`);
  return html.split(`="${key}" content="`)[1].split('"')[0];
}

test('theme detail HTML has its own title, story, poster and canonical URL before React runs', async context => {
  const poster = 'https://storage.googleapis.com/bucket/poster.png?sig=a%2Bb&expires=123';
  const fetch = context.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.href, 'https://api.example.test/api/v1/themes/007');
    return Response.json({ themeName: '  달 & 별  ', synopsis: '첫 줄\n\n두 번째 줄', img: poster });
  });
  const response = await requestPreview('/theme/007/');
  assert.equal(response.handled, true);
  assert.equal(response.statusCode, 200);
  assert.equal(response.headers['Content-Type'], 'text/html; charset=utf-8');
  assert.equal(response.headers['Content-Length'], Buffer.byteLength(response.body));
  assert.match(response.body, /<title>달 &amp; 별<\/title>/);
  assert.match(response.body, /<link rel="canonical" href="https:\/\/roominus.test\/theme\/007"/);
  assert.match(response.body, /<div id="root"><\/div>/);
  assert.equal(readMeta(response.body, 'og:type'), 'article');
  assert.equal(readMeta(response.body, 'og:url'), 'https://roominus.test/theme/007');
  assert.equal(readMeta(response.body, 'og:title'), '달 &amp; 별');
  assert.equal(readMeta(response.body, 'og:description'), '첫 줄 두 번째 줄');
  const image = new URL(readMeta(response.body, 'og:image'));
  assert.equal(image.origin + image.pathname, 'https://roominus.test/api/image-proxy');
  assert.equal(image.searchParams.get('url'), poster);
  assert.equal(readMeta(response.body, 'twitter:image'), image.href);
  assert.doesNotMatch(response.body, /og:image:width|og:image:height/);
  assert.equal(fetch.mock.callCount(), 1);
});

test('review detail shares the theme title and poster with escaped review text and a separate URL', async context => {
  const fetch = context.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.deepEqual(init.headers, { Accept: 'application/json' });
    assert.ok(init.signal instanceof AbortSignal);
    return Response.json(url.pathname.endsWith('/reviews/21')
      ? { themeId: 7, reviewComment: '"총평" <재미> $&' }
      : { themeName: '별의 방', synopsis: '테마 스토리', img: '/posters/theme.jpg?x=1&y=2' });
  });
  const response = await requestPreview('/theme/007/review/21');
  assert.deepEqual(fetch.mock.calls.map(call => call.arguments[0].pathname), ['/api/v1/themes/007', '/api/v1/themes/007/reviews/21']);
  assert.equal(readMeta(response.body, 'room-in-us:share-preview'), '/theme/007/review/21');
  assert.equal(readMeta(response.body, 'og:title'), '별의 방');
  assert.equal(readMeta(response.body, 'og:url'), 'https://roominus.test/theme/007/review/21');
  assert.equal(readMeta(response.body, 'og:description'), '&quot;총평&quot; &lt;재미&gt; $&amp;');
  assert.equal(readMeta(response.body, 'twitter:description'), readMeta(response.body, 'og:description'));
  assert.equal(readMeta(response.body, 'og:image'), 'https://roominus.test/posters/theme.jpg?x=1&amp;y=2');
  assert.doesNotMatch(response.body, /테마 스토리/);
});

test('missing or unavailable review text falls back independently of the theme title and image', async context => {
  const fetch = context.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.endsWith('/reviews/21')) return new Response('Not found', { status: 404 });
    return Response.json({ themeName: '별의 방', synopsis: '테마 스토리', img: 'https://img.example.test/poster.png' });
  });
  const partial = await requestPreview('/theme/7/review/21');
  assert.equal(readMeta(partial.body, 'og:title'), '별의 방');
  assert.equal(readMeta(partial.body, 'og:image'), 'https://img.example.test/poster.png');
  assert.equal(readMeta(partial.body, 'og:description'), '방탈출 플레이 후기와 평가를 자세히 확인해보세요.');

  fetch.mock.mockImplementation(async () => { throw new DOMException('expired', 'TimeoutError'); });
  const fallback = await requestPreview('/theme/7');
  assert.equal(fallback.statusCode, 200);
  assert.equal(readMeta(fallback.body, 'og:image'), 'https://roominus.test/og-image.png');
  assert.equal(readMeta(fallback.body, 'og:image:width'), '1200');
  assert.equal(readMeta(fallback.body, 'og:url'), 'https://roominus.test/theme/7');
});

test('non-detail paths do not call the API and HEAD returns headers without the HTML body', async context => {
  const fetch = context.mock.method(globalThis, 'fetch', async () => Response.json({ themeName: '별의 방' }));
  for (const pathname of ['/home', '/review/share', '/assets/app.js', '/theme/%2F', '/theme/7/review/21/extra']) {
    assert.equal((await requestPreview(pathname)).handled, false);
  }
  assert.equal((await requestPreview('/theme/7', { apiBaseUrl: '' })).handled, false);
  assert.equal(fetch.mock.callCount(), 0);
  const response = await requestPreview('/theme/7', { method: 'HEAD' });
  assert.equal(response.handled, true);
  assert.equal(response.statusCode, 200);
  assert.ok(response.headers['Content-Length'] > 0);
  assert.equal(response.body, undefined);
});

test('the client preserves the initial preview and resumes normal SEO on SPA navigation', () => {
  const location = { pathname: '/theme/7/review/21' };
  let serverPreview = {
    getAttribute: () => '/theme/7/review/21',
    remove() { serverPreview = null; },
  };
  const document = {
    title: '별의 방',
    head: {
      querySelector: selector => selector.includes('room-in-us:share-preview') ? serverPreview : null,
      appendChild() {},
    },
    createElement: () => ({ setAttribute() {} }),
  };
  const filename = path.resolve(__dirname, '../src/shared/seo/SeoHead.ts');
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const exports = {};
  vm.runInNewContext(code, {
    document,
    exports,
    require: name => ({
      react: { useEffect: callback => callback() },
      'react-router-dom': { useLocation: () => location },
      './seoConfig': { getSeoForPath: pathname => ({ title: `페이지 ${pathname}`, description: '내용', image: 'og-image.png' }) },
    }[name]),
  }, { filename });

  exports.default();
  exports.default();
  assert.equal(document.title, '별의 방');
  location.pathname = '/home';
  exports.default();
  assert.equal(serverPreview, null);
  assert.equal(document.title, '페이지 /home');
});
