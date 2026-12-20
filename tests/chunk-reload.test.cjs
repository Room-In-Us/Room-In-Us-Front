const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { spawn } = require('node:child_process');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');

// #530 배포로 옛 페이지 JS가 없어지면 한 번만 새로고침하고, 10초 안에 또 실패하면 오류를 넘긴다
function loadChunkReload({ now, stored, storageBroken = false }) {
  const storage = new Map(stored === undefined ? [] : [['chunkReloadAt', String(stored)]]);
  const reloads = [];
  const filename = path.join(root, 'src/shared/utils/chunkReload.ts');
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module, exports: module.exports, Promise,
    Date: { now: () => now },
    sessionStorage: {
      getItem: key => { if (storageBroken) throw new Error('blocked'); return storage.get(key) ?? null; },
      setItem: (key, value) => { if (storageBroken) throw new Error('blocked'); storage.set(key, value); },
    },
    window: { location: { reload: () => reloads.push(now) } },
  });
  return { reloadOnChunkError: module.exports.reloadOnChunkError, storage, reloads };
}

const settled = promise => Promise.race([promise.then(v => ({ v }), e => ({ e })), new Promise(r => setTimeout(() => r('pending'), 20))]);

test('a failed page chunk reloads once, then gives up within 10s so the error screen shows (#530)', async () => {
  const error = new Error('Failed to fetch dynamically imported module');

  const first = loadChunkReload({ now: 100_000 });
  assert.equal(await settled(first.reloadOnChunkError(Promise.reject(error))), 'pending');
  assert.deepEqual(first.reloads, [100_000]); assert.equal(first.storage.get('chunkReloadAt'), '100000');

  const again = loadChunkReload({ now: 105_000, stored: 100_000 });
  assert.deepEqual(await settled(again.reloadOnChunkError(Promise.reject(error))), { e: error });
  assert.deepEqual(again.reloads, []);

  const later = loadChunkReload({ now: 111_000, stored: 100_000 });
  assert.equal(await settled(later.reloadOnChunkError(Promise.reject(error))), 'pending');
  assert.deepEqual(later.reloads, [111_000]);

  const blocked = loadChunkReload({ now: 100_000, storageBroken: true });
  assert.deepEqual(await settled(blocked.reloadOnChunkError(Promise.reject(error))), { e: error });
  assert.deepEqual(blocked.reloads, []);

  const ok = loadChunkReload({ now: 100_000 });
  assert.deepEqual(await settled(ok.reloadOnChunkError(Promise.resolve('page'))), { v: 'page' });
  assert.deepEqual(ok.reloads, []);
});

test('server answers 404 for a missing /assets file but keeps SPA fallback for page URLs (#530)', async context => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'riu-server-'));
  context.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.cpSync(path.join(root, 'server'), path.join(dir, 'server'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'dist/assets'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'dist/index.html'), '<!doctype html><title>app</title>');
  fs.writeFileSync(path.join(dir, 'dist/assets/live.js'), 'export default 1;');

  const port = 40000 + Math.floor(Math.random() * 10000);
  const server = spawn(process.execPath, [path.join(dir, 'server/app.mjs')], { env: { ...process.env, PORT: String(port), VITE_SERVER_URL_API: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
  context.after(() => server.kill());
  await new Promise(resolve => server.stdout.on('data', chunk => { if (String(chunk).includes('listening')) resolve(); }));

  const get = async pathname => {
    const response = await fetch(`http://127.0.0.1:${port}${pathname}`);
    return { status: response.status, type: response.headers.get('content-type'), body: await response.text() };
  };
  assert.deepEqual(await get('/assets/OldPage-abc123.js'), { status: 404, type: null, body: '' });
  assert.equal((await get('/assets/live.js')).type, 'text/javascript; charset=utf-8');
  for (const pathname of ['/', '/level', '/mypage/reviews']) {
    const page = await get(pathname);
    assert.equal(page.status, 200, pathname); assert.match(page.body, /<title>app<\/title>/, pathname);
  }
});
