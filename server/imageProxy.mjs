import { themeImageHosts } from './themeImageHosts.mjs';

const ALLOWED_IMAGE_HOSTS = new Set([
  'firebasestorage.googleapis.com',
  'storage.googleapis.com',
  'naverbooking-phinf.pstatic.net',
  'xn--2e0b040a4xj.com',
  '지구별.com',
  ...themeImageHosts,
]);

const UPSTREAM_TIMEOUT_MS = 10_000;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

class ImageProxyError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'ImageProxyError';
    this.statusCode = statusCode;
  }
}

function normalizeImageUrl(imageUrl) {
  if (Array.isArray(imageUrl)) {
    return imageUrl[0];
  }

  return imageUrl;
}

function parseAllowedImageUrl(imageUrl) {
  const normalizedUrl = normalizeImageUrl(imageUrl);

  if (!normalizedUrl) {
    throw new ImageProxyError(400, 'Missing url query parameter.');
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(normalizedUrl);
  } catch {
    throw new ImageProxyError(400, 'Invalid image url.');
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol) || !ALLOWED_IMAGE_HOSTS.has(parsedUrl.hostname)
    || parsedUrl.username || parsedUrl.password || parsedUrl.port) {
    throw new ImageProxyError(403, 'Image host is not allowed.');
  }

  return parsedUrl;
}

async function fetchAllowedImage(imageUrl) {
  let parsedUrl = parseAllowedImageUrl(imageUrl);
  const signal = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
  let upstreamResponse;

  for (let redirects = 0; redirects <= 5; redirects++) {
    const headers = { accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8' };
    const options = {
      headers,
      redirect: 'manual',
      signal,
    };
    upstreamResponse = await fetch(parsedUrl, options);
    if (upstreamResponse.status === 403) {
      await upstreamResponse.body?.cancel();
      upstreamResponse = await fetch(parsedUrl, { ...options, headers: { ...headers, referer: `${parsedUrl.origin}/` } });
    }
    if (![301, 302, 303, 307, 308].includes(upstreamResponse.status)) break;
    await upstreamResponse.body?.cancel();
    const location = upstreamResponse.headers.get('location');
    if (!location || redirects === 5) throw new ImageProxyError(502, 'Invalid upstream image redirect.');
    // 매 리디렉션마다 허용 호스트를 다시 확인해 내부 주소나 임의 서버로의 요청을 막는다.
    parsedUrl = parseAllowedImageUrl(new URL(location, parsedUrl).href);
  }

  if (!upstreamResponse.ok) {
    await upstreamResponse.body?.cancel();
    throw new ImageProxyError(upstreamResponse.status, 'Failed to fetch upstream image.');
  }

  let contentType = (upstreamResponse.headers.get('content-type') || 'application/octet-stream').split(';')[0].trim().toLowerCase();

  if (!contentType.startsWith('image/') && contentType !== 'application/octet-stream') {
    await upstreamResponse.body?.cancel();
    throw new ImageProxyError(502, 'Upstream response is not an image.');
  }

  const declaredLength = Number(upstreamResponse.headers.get('content-length'));

  if (Number.isFinite(declaredLength) && declaredLength > MAX_IMAGE_BYTES) {
    await upstreamResponse.body?.cancel();
    throw new ImageProxyError(413, 'Image is too large to proxy.');
  }

  const chunks = [];
  let size = 0;
  if (!upstreamResponse.body) throw new ImageProxyError(502, 'Upstream image is empty.');
  for await (const chunk of upstreamResponse.body) {
    size += chunk.byteLength;
    if (size > MAX_IMAGE_BYTES) throw new ImageProxyError(413, 'Image is too large to proxy.');
    chunks.push(chunk);
  }
  const buffer = Buffer.concat(chunks);
  if (!buffer.length) throw new ImageProxyError(502, 'Upstream image is empty.');

  // 일부 저장소는 실제 PNG/JPEG에도 application/octet-stream을 반환한다.
  if (contentType === 'application/octet-stream') {
    contentType = detectImageContentType(buffer);
    if (!contentType) throw new ImageProxyError(502, 'Upstream response is not an image.');
  }

  return {
    buffer,
    cacheControl: upstreamResponse.headers.get('cache-control') || 'public, max-age=3600',
    contentType,
    etag: upstreamResponse.headers.get('etag'),
    lastModified: upstreamResponse.headers.get('last-modified'),
  };
}

function detectImageContentType(buffer) {
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return 'image/jpeg';
  if (['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6))) return 'image/gif';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (buffer.toString('ascii', 4, 8) === 'ftyp' && ['avif', 'avis'].includes(buffer.toString('ascii', 8, 12))) return 'image/avif';
  return null;
}

export { ALLOWED_IMAGE_HOSTS, ImageProxyError, fetchAllowedImage, normalizeImageUrl };
