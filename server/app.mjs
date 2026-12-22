import http from 'node:http';
import { createReadStream } from 'node:fs';
import { access, readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { handleImageProxyRequest } from './imageProxyHandler.mjs';
import { handleSharePreviewRequest } from './sharePreview.mjs';
import { handleSitemapRequest } from './sitemap.mjs';

const serverRoot = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const distDir = resolve(serverRoot, 'dist');
const indexPath = join(distDir, 'index.html');
const port = Number(process.env.PORT || 80);

const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.gif', 'image/gif'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.webp', 'image/webp'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.xml', 'application/xml; charset=utf-8'],
]);

// 글자 파일만 gzip으로 보낸다. 해시가 붙은 assets는 내용이 안 바뀌어서 압축 결과를 메모리에 둔다.
const compressibleExtensions = new Set(['.css', '.html', '.js', '.json', '.map', '.svg', '.txt']);
const gzipCache = new Map(); // ponytail: 빌드 결과 전체를 담아도 수 MB라 상한 없이 둠, 커지면 LRU로

function setResponseHeaders(response, headers = {}) {
  Object.entries(headers).forEach(([key, value]) => {
    if (value) {
      response.setHeader(key, value);
    }
  });
}

function sendJson(response, statusCode, payload) {
  const body = JSON.stringify(payload);
  response.statusCode = statusCode;
  setResponseHeaders(response, {
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
    'Content-Type': 'application/json; charset=utf-8',
  });
  response.end(body);
}

function sendMethodNotAllowed(response, allowedMethods) {
  response.statusCode = 405;
  response.setHeader('Allow', allowedMethods);
  response.end();
}

function resolveDistPath(pathname) {
  // /theme/%C0처럼 풀 수 없는 주소는 파일이 없는 것으로 보고 일반 화면을 준다 (#604)
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const normalizedPath = normalize(decodedPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const resolvedPath = resolve(distDir, `.${normalizedPath.startsWith(sep) ? normalizedPath : `${sep}${normalizedPath}`}`);

  if (!resolvedPath.startsWith(`${distDir}${sep}`) && resolvedPath !== distDir) {
    return null;
  }

  return resolvedPath;
}

async function serveFile(request, response, filePath) {
  const fileStat = await stat(filePath);
  const extension = extname(filePath).toLowerCase();
  const isAssetFile = filePath.includes(`${sep}assets${sep}`);
  const isCompressible = compressibleExtensions.has(extension);
  const acceptsGzip = /\bgzip\b/.test(request.headers['accept-encoding'] || '');

  if (isCompressible && acceptsGzip) {
    let body = isAssetFile ? gzipCache.get(filePath) : undefined;
    if (!body) {
      body = gzipSync(await readFile(filePath));
      if (isAssetFile) gzipCache.set(filePath, body);
    }
    response.statusCode = 200;
    setResponseHeaders(response, {
      'Cache-Control': isAssetFile ? 'public, max-age=31536000, immutable' : 'no-cache',
      'Content-Encoding': 'gzip',
      'Content-Length': body.length,
      'Content-Type': contentTypes.get(extension) || 'application/octet-stream',
      Vary: 'Accept-Encoding',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
    return;
  }

  response.statusCode = 200;
  if (isCompressible) response.setHeader('Vary', 'Accept-Encoding');
  setResponseHeaders(response, {
    'Cache-Control': isAssetFile ? 'public, max-age=31536000, immutable' : 'no-cache',
    'Content-Length': fileStat.size,
    'Content-Type': contentTypes.get(extension) || 'application/octet-stream',
  });

  if (request.method === 'HEAD') {
    response.end();
    return;
  }

  createReadStream(filePath).pipe(response);
}

async function handleRequest(request, response) {
  const requestUrl = new URL(request.url, `http://${request.headers.host}`);

  // dev 사이트는 검색엔진 색인에서 뺀다. robots.txt로 막으면 이미 색인된 주소를 못 지워서 헤더로 알린다 (#594)
  if (/^dev\./i.test(String(request.headers['x-forwarded-host'] || request.headers.host || ''))) {
    response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }

  if (requestUrl.pathname === '/api/image-proxy') {
    await handleImageProxyRequest(request, response);
    return;
  }

  // 다른 사이트가 화면을 iframe으로 덮지 못하게 한다(클릭재킹). 같은 사이트 iframe은 허용 (#539)
  response.setHeader('X-Frame-Options', 'SAMEORIGIN');
  response.setHeader('Content-Security-Policy', "frame-ancestors 'self'");

  if (!['GET', 'HEAD'].includes(request.method)) {
    sendMethodNotAllowed(response, 'GET, HEAD');
    return;
  }

  // 정적 sitemap 뒤에 테마 상세 주소를 붙여 준다 (#591)
  if (requestUrl.pathname === '/sitemap.xml') {
    await handleSitemapRequest(request, response, {
      sitemapPath: join(distDir, 'sitemap.xml'),
      apiBaseUrl: process.env.VITE_SERVER_URL_API,
      siteUrl: process.env.VITE_SITE_URL,
    });
    return;
  }

  const requestedPath = requestUrl.pathname === '/' ? indexPath : resolveDistPath(requestUrl.pathname);

  try {
    if (requestedPath) {
      await access(requestedPath);
      const requestedStat = await stat(requestedPath);

      if (requestedStat.isFile()) {
        await serveFile(request, response, requestedPath);
        return;
      }
    }
  } catch {
    // Fall through to SPA index.html.
  }

  // 없는 JS·CSS에 index.html을 주면 브라우저가 형식 오류로 헤맨다. 바로 404로 실패시켜 새로고침 복구가 돌게 한다 (#530)
  if (requestUrl.pathname.startsWith('/assets/')) {
    response.statusCode = 404;
    response.setHeader('Cache-Control', 'no-store');
    response.end();
    return;
  }

  const servedPreview = await handleSharePreviewRequest(request, response, {
    pathname: requestUrl.pathname,
    indexPath,
    apiBaseUrl: process.env.VITE_SERVER_URL_API,
    siteUrl: process.env.VITE_SITE_URL,
  });
  if (servedPreview) return;

  await serveFile(request, response, indexPath);
}

const server = http.createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    console.error('[server] request handling failed:', error);
    sendJson(response, 500, { message: 'Internal Server Error' });
  });
});

server.listen(port, () => {
  console.log(`[server] listening on port ${port}`);
});
