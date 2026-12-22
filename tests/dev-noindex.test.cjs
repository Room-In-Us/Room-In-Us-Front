const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const test = require('node:test');
const { spawn } = require('node:child_process');

const PORT = 5391;

function head(host) {
  return new Promise((resolve, reject) => {
    const request = http.request({ port: PORT, path: '/assets/none.js', method: 'HEAD', headers: { Host: host } }, response => {
      response.resume();
      resolve(response.headers);
    });
    request.on('error', reject);
    request.end();
  });
}

test('#594 dev 주소 응답에만 검색 제외 헤더를 붙인다', async context => {
  const server = spawn(process.execPath, [path.resolve(__dirname, '../server/app.mjs')], { env: { ...process.env, PORT: String(PORT) } });
  context.after(() => server.kill());
  await new Promise((resolve, reject) => {
    server.stdout.on('data', chunk => String(chunk).includes('listening') && resolve());
    server.on('exit', code => reject(new Error(`server exited ${code}`)));
  });

  assert.equal((await head('dev.roominus.kr'))['x-robots-tag'], 'noindex, nofollow');
  assert.equal((await head('roominus.kr'))['x-robots-tag'], undefined);
  assert.equal((await head('www.roominus.kr'))['x-robots-tag'], undefined);
});
