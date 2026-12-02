const assert = require('node:assert/strict');
const test = require('node:test');

const proxy = import('../server/imageProxy.mjs');
const handler = import('../server/imageProxyHandler.mjs');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64');
const imageResponse = (options = {}) => new Response(png, { headers: { 'Content-Type': 'image/png' }, ...options });
const responseRecorder = () => ({ headers: {}, setHeader(name, value) { this.headers[name] = value; }, end(body) { this.body = body; } });

test('image proxy supports audited theme providers while preserving each host and signed query', async context => {
  const { fetchAllowedImage } = await proxy;
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (url, options) => { calls.push({ url: String(url), options }); return imageResponse(); });
  for (const url of [
    'https://storage.googleapis.com/bucket/theme.png?signature=a%2Bb&expires=123',
    'https://d1kqa23lh2nxjx.cloudfront.net/file/theme_info/theme.png',
    'https://i.postimg.cc/theme.png',
    'https://playtheworld-opengame.s3.ap-northeast-2.amazonaws.com/theme.png',
  ]) {
    const result = await fetchAllowedImage(url);
    assert.deepEqual(result.buffer, png);
    assert.equal(calls.at(-1).url, url);
    assert.equal(calls.at(-1).options.redirect, 'manual');
  }
});

test('image proxy rejects unknown hosts, credentials, nonstandard ports and non-HTTP protocols before fetching', async context => {
  const { fetchAllowedImage } = await proxy;
  const fetch = context.mock.method(globalThis, 'fetch', async () => { throw Error('must not fetch'); });
  for (const url of [
    'http://127.0.0.1/theme.png', 'http://169.254.169.254/latest/meta-data',
    'https://storage.googleapis.com.attacker.example/theme.png',
    'https://user:password@storage.googleapis.com/theme.png',
    'https://storage.googleapis.com:8443/theme.png',
    'file:///etc/passwd', 'data:image/png;base64,AA==',
  ]) await assert.rejects(fetchAllowedImage(url), error => error.statusCode === 403);
  await assert.rejects(fetchAllowedImage('not a url'), error => error.statusCode === 400);
  await assert.rejects(fetchAllowedImage(null), error => error.statusCode === 400);
  assert.equal(fetch.mock.callCount(), 0);
});

test('image redirects follow trusted hosts and reject an untrusted target before a second request', async context => {
  const { fetchAllowedImage } = await proxy;
  const calls = [];
  context.mock.method(globalThis, 'fetch', async url => {
    calls.push(String(url));
    return calls.length === 1 ? new Response(null, { status: 308, headers: { Location: 'https://xphobia.net/theme.png' } }) : imageResponse();
  });
  await fetchAllowedImage('https://www.xphobia.net/theme.png');
  assert.deepEqual(calls, ['https://www.xphobia.net/theme.png', 'https://xphobia.net/theme.png']);
  calls.length = 0;
  context.mock.method(globalThis, 'fetch', async url => {
    calls.push(String(url)); return new Response(null, { status: 302, headers: { Location: 'http://127.0.0.1/private' } });
  });
  await assert.rejects(fetchAllowedImage('https://storage.googleapis.com/theme.png'), error => error.statusCode === 403);
  assert.equal(calls.length, 1);
});

test('image proxy bounds redirect loops and retries hotlink restrictions with the source origin', async context => {
  const { fetchAllowedImage } = await proxy;
  const fetch = context.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 302, headers: { Location: '/theme.png' } }));
  await assert.rejects(fetchAllowedImage('https://storage.googleapis.com/theme.png'), error => error.statusCode === 502);
  assert.equal(fetch.mock.callCount(), 6);
  const referers = [];
  context.mock.method(globalThis, 'fetch', async (url, options) => {
    referers.push(options.headers.referer);
    return options.headers.referer ? imageResponse() : new Response('forbidden', { status: 403 });
  });
  await fetchAllowedImage('https://www.dumbndumber.kr/theme.png');
  assert.deepEqual(referers, [undefined, 'https://www.dumbndumber.kr/']);
});

test('generic binary image responses are recognized by bytes, while HTML and empty images fail', async context => {
  const { fetchAllowedImage } = await proxy;
  context.mock.method(globalThis, 'fetch', async () => new Response(png, { headers: { 'Content-Type': 'application/octet-stream' } }));
  assert.equal((await fetchAllowedImage('https://storage.googleapis.com/theme.png')).contentType, 'image/png');
  for (const [body, contentType] of [['<html>error</html>', 'text/html'], ['not an image', 'application/octet-stream'], ['', 'image/png']]) {
    context.mock.method(globalThis, 'fetch', async () => new Response(body, { headers: { 'Content-Type': contentType } }));
    await assert.rejects(fetchAllowedImage('https://storage.googleapis.com/theme.png'), error => error.statusCode === 502);
  }
});

test('image proxy cancels oversized declared and chunked bodies', async context => {
  const { fetchAllowedImage } = await proxy;
  let cancelled = false;
  const body = () => new ReadableStream({ pull(controller) { controller.enqueue(new Uint8Array(8 * 1024 * 1024)); }, cancel() { cancelled = true; } });
  context.mock.method(globalThis, 'fetch', async () => new Response(body(), { headers: { 'Content-Type': 'image/png', 'Content-Length': 16 * 1024 * 1024 } }));
  await assert.rejects(fetchAllowedImage('https://storage.googleapis.com/theme.png'), error => error.statusCode === 413);
  assert.equal(cancelled, true);
  cancelled = false;
  context.mock.method(globalThis, 'fetch', async () => new Response(body(), { headers: { 'Content-Type': 'image/png' } }));
  await assert.rejects(fetchAllowedImage('https://storage.googleapis.com/theme.png'), error => error.statusCode === 413);
  assert.equal(cancelled, true);
});

test('Node and Vercel share GET/HEAD handling, cache headers and error responses', async context => {
  const { handleImageProxyRequest } = await handler;
  const vercel = (await import('../api/image-proxy.js')).default;
  assert.equal(vercel, handleImageProxyRequest);
  context.mock.method(globalThis, 'fetch', async () => imageResponse({ headers: { 'Content-Type': 'image/png', ETag: 'theme-v1', 'Cache-Control': 'public, max-age=60' } }));
  for (const method of ['GET', 'HEAD']) {
    const response = responseRecorder();
    await vercel({ method, url: `/api/image-proxy?url=${encodeURIComponent('https://storage.googleapis.com/theme.png')}` }, response);
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers['Content-Type'], 'image/png');
    assert.equal(response.headers['Content-Length'], png.length);
    assert.equal(response.headers.ETag, 'theme-v1');
    assert.equal(response.headers['Cache-Control'], 'public, max-age=60');
    assert.equal(response.headers['X-Content-Type-Options'], 'nosniff');
    if (method === 'GET') assert.deepEqual(response.body, png); else assert.equal(response.body, undefined);
  }
  for (const [method, url, status] of [['GET', '/api/image-proxy', 400], ['POST', '/api/image-proxy', 405], ['GET', '/api/image-proxy?url=https://localhost/private', 403]]) {
    const response = responseRecorder();
    await handleImageProxyRequest({ method, url }, response);
    assert.equal(response.statusCode, status);
    assert.equal(response.headers['Cache-Control'], 'no-store');
  }
  context.mock.method(globalThis, 'fetch', async () => { throw new DOMException('expired', 'TimeoutError'); });
  const timedOut = responseRecorder();
  await handleImageProxyRequest({ method: 'GET', url: '/api/image-proxy', query: { url: ['https://storage.googleapis.com/theme.png'] } }, timedOut);
  assert.equal(timedOut.statusCode, 504);
});

test('Vite development and preview intercept only the image proxy before other API routing', async context => {
  const { imageProxyPlugin } = await import('../server/imageProxyPlugin.mjs');
  context.mock.method(globalThis, 'fetch', async () => imageResponse());
  for (const configure of ['configureServer', 'configurePreviewServer']) {
    let middleware;
    imageProxyPlugin()[configure]({ middlewares: { use(fn) { middleware = fn; } } });
    let next = 0;
    await middleware({ url: '/api/themes' }, responseRecorder(), () => { next++; });
    assert.equal(next, 1);
    const response = responseRecorder();
    await middleware({ method: 'GET', url: '/api/image-proxy?url=https%3A%2F%2Fstorage.googleapis.com%2Ftheme.png' }, response, () => { next++; });
    assert.equal(next, 1);
    assert.equal(response.statusCode, 200);
  }
});
