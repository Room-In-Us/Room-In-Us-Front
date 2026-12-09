import { readFile } from 'node:fs/promises';
import { ALLOWED_IMAGE_HOSTS } from './imageProxy.mjs';

const DEFAULT_SITE_URL = 'https://roominus.kr';
const METADATA_BLOCK = /<!-- share-metadata:start -->[\s\S]*?<!-- share-metadata:end -->/;

function httpUrl(value, base) {
  if (typeof value !== 'string' || !value.trim()) return null;

  try {
    const url = new URL(value, base);
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url;
  } catch {
    return null;
  }
  return null;
}

function parseDetailPath(pathname) {
  const match = /^\/theme\/([^/]+)(?:\/review\/([^/]+))?\/*$/i.exec(pathname);
  if (!match) return null;

  try {
    const themeId = decodeURIComponent(match[1]);
    const reviewId = match[2] === undefined ? undefined : decodeURIComponent(match[2]);
    if (!/^\d+$/.test(themeId) || (reviewId !== undefined && !/^\d+$/.test(reviewId))) return null;
    return { themeId, reviewId };
  } catch {
    return null;
  }
}

async function fetchPublicDetail(baseUrl, path, signal) {
  try {
    const response = await fetch(new URL(path, baseUrl), {
      headers: { Accept: 'application/json' },
      signal,
    });
    if (response.ok) return await response.json();
    await response.body?.cancel();
  } catch {
    // 공개 API가 응답하지 않아도 상세 페이지 HTML은 제공한다.
  }
  return null;
}

function getPosterUrl(value, siteUrl) {
  const poster = httpUrl(value, siteUrl);
  if (!poster || poster.origin === siteUrl.origin || poster.port || !ALLOWED_IMAGE_HOSTS.has(poster.hostname)) {
    return poster;
  }

  const proxyUrl = new URL('/api/image-proxy', siteUrl);
  proxyUrl.searchParams.set('url', poster.href);
  return proxyUrl;
}

function plainText(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

async function getSharePreview(pathname, { apiBaseUrl, siteUrl }) {
  const route = parseDetailPath(pathname);
  if (!route) return null;

  const site = httpUrl(siteUrl) ?? new URL(DEFAULT_SITE_URL);
  const api = httpUrl(apiBaseUrl, site);
  if (!api) return null;

  // Vite의 API 주소가 /api/v1 같은 경로를 포함해도 해당 경로 아래에서 조회한다.
  api.pathname = `${api.pathname.replace(/\/+$/, '')}/`;
  const { themeId, reviewId } = route;
  const themePath = `themes/${themeId}`;
  const signal = AbortSignal.timeout(2500);
  const [theme, review] = await Promise.all([
    fetchPublicDetail(api, themePath, signal),
    reviewId === undefined ? null : fetchPublicDetail(api, `${themePath}/reviews/${reviewId}`, signal),
  ]);

  const isReview = reviewId !== undefined;
  const canonicalPath = `/theme/${themeId}${isReview ? `/review/${reviewId}` : ''}`;
  const poster = getPosterUrl(theme?.img, site);
  const reviewComment = review?.themeId != null && String(review.themeId) === themeId.replace(/^0+(?=\d)/, '')
    ? review.reviewComment
    : null;
  const description = isReview
    ? plainText(reviewComment) || '방탈출 플레이 후기와 평가를 자세히 확인해보세요.'
    : plainText(theme?.synopsis) || '방탈출 테마의 상세 정보, 가격, 후기와 예약 링크를 확인해보세요.';

  return {
    pathname,
    canonicalUrl: new URL(canonicalPath, site).href,
    title: plainText(theme?.themeName) || (isReview ? '방탈출 후기 상세 | Room-In-Us' : '방탈출 테마 상세 | Room-In-Us'),
    description,
    imageUrl: (poster ?? new URL('/og-image.png', site)).href,
    hasPoster: Boolean(poster),
  };
}

const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = value => value.replace(/[&<>"']/g, character => htmlEntities[character]);

function renderSharePreview(indexHtml, preview) {
  const [pathname, canonicalUrl, title, description, imageUrl] = [
    preview.pathname, preview.canonicalUrl, preview.title, preview.description, preview.imageUrl,
  ].map(escapeHtml);
  const imageDimensions = preview.hasPoster ? '' : `
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />`;

  return indexHtml.replace(METADATA_BLOCK, () => `<meta name="room-in-us:share-preview" content="${pathname}" />
    <title>${title}</title>
    <link rel="canonical" href="${canonicalUrl}" />
    <meta name="description" content="${description}" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:image" content="${imageUrl}" />${imageDimensions}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${imageUrl}" />`);
}

export async function handleSharePreviewRequest(request, response, { pathname, indexPath, apiBaseUrl, siteUrl }) {
  const preview = await getSharePreview(pathname, { apiBaseUrl, siteUrl });
  if (!preview) return false;

  const html = renderSharePreview(await readFile(indexPath, 'utf8'), preview);
  response.statusCode = 200;
  response.setHeader('Cache-Control', 'no-cache');
  response.setHeader('Content-Length', Buffer.byteLength(html));
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.end(request.method === 'HEAD' ? undefined : html);
  return true;
}
