const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { spawn } = require('node:child_process');

const PORT = 5392;

function get(pathname) {
  return new Promise((resolve, reject) => {
    http.get({ port: PORT, path: pathname }, response => {
      let body = '';
      response.on('data', chunk => { body += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, body }));
    }).on('error', reject);
  });
}

test('#604 풀 수 없는 % 주소도 500 대신 일반 화면(index.html)을 준다', async context => {
  // 빌드 없이 돌도록 서버 파일과 간단한 index.html을 임시 폴더에 둔다
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'riu-server-'));
  fs.cpSync(path.resolve(__dirname, '../server'), path.join(root, 'server'), { recursive: true });
  fs.mkdirSync(path.join(root, 'dist'));
  fs.writeFileSync(path.join(root, 'dist/index.html'), '<html><body><div id="root"></div></body></html>');

  const server = spawn(process.execPath, [path.join(root, 'server/app.mjs')], { env: { ...process.env, PORT: String(PORT), VITE_SERVER_URL_API: '' } });
  context.after(() => { server.kill(); fs.rmSync(root, { recursive: true, force: true }); });
  await new Promise((resolve, reject) => {
    server.stdout.on('data', chunk => String(chunk).includes('listening') && resolve());
    server.on('exit', code => reject(new Error(`server exited ${code}`)));
  });

  for (const pathname of ['/theme/%C0', '/%ED%A0%80', '/abc%zz']) {
    const response = await get(pathname);
    assert.equal(response.status, 200, pathname);
    assert.match(response.body, /<div id="root"><\/div>/, pathname);
  }
});
