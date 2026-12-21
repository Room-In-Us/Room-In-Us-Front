const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');

test('front server forbids framing by other sites on every page response (#539)', async context => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'riu-frame-'));
  context.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.cpSync(path.join(root, 'server'), path.join(dir, 'server'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'dist/assets'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'dist/index.html'), '<!doctype html><title>app</title>');

  const port = 40000 + Math.floor(Math.random() * 10000);
  const server = spawn(process.execPath, [path.join(dir, 'server/app.mjs')], { env: { ...process.env, PORT: String(port), VITE_SERVER_URL_API: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
  context.after(() => server.kill());
  await new Promise(resolve => server.stdout.on('data', chunk => { if (String(chunk).includes('listening')) resolve(); }));

  for (const [pathname, method] of [['/', 'GET'], ['/theme/1', 'GET'], ['/mypage', 'HEAD']]) {
    const response = await fetch(`http://127.0.0.1:${port}${pathname}`, { method, headers: { 'Accept-Encoding': 'gzip' } });
    assert.equal(response.status, 200, pathname);
    assert.equal(response.headers.get('x-frame-options'), 'SAMEORIGIN', pathname);
    assert.equal(response.headers.get('content-security-policy'), "frame-ancestors 'self'", pathname);
  }
});
