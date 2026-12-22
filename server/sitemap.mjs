import { readFile } from 'node:fs/promises';

const DEFAULT_SITE_URL = 'https://roominus.kr';
const CACHE_MS = 6 * 60 * 60 * 1000; // 테마는 하루에 몇 개 바뀌는 정도라 6시간마다 새로 받는다
const PAGE_SIZE = 500;
const MAX_PAGES = 20; // ponytail: 테마 1만 개까지. 파일당 URL 5만 개 제한이 가까워지면 sitemap index로 나눈다

let cache = null; // { at, body }

// 공개 테마 목록 API(GET /themes)에서 활성 테마 번호를 모두 받는다. 중간에 실패하면 전체를 실패로 본다.
async function fetchThemeIds(apiBaseUrl) {
  const api = new URL(apiBaseUrl);
  api.pathname = `${api.pathname.replace(/\/+$/, '')}/`;
  const ids = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const url = new URL('themes', api);
    url.searchParams.set('page', String(page));
    url.searchParams.set('size', String(PAGE_SIZE));
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`themes ${response.status}`);
    const data = await response.json();
    (data.contents ?? []).forEach(theme => {
      if (Number.isInteger(theme?.themeId)) ids.push(theme.themeId);
    });
    if (!data.hasNextPage) break;
  }
  return [...new Set(ids)];
}

// 정적 sitemap(public/sitemap.xml) 뒤에 테마 상세 주소를 붙인다.
export async function buildSitemap({ sitemapPath, apiBaseUrl, siteUrl }) {
  const staticXml = await readFile(sitemapPath, 'utf8');
  let ids = [];
  try {
    if (apiBaseUrl) ids = await fetchThemeIds(apiBaseUrl);
  } catch (error) {
    console.error('[sitemap] 테마 목록 조회 실패:', error.message);
  }

  const site = siteUrl || DEFAULT_SITE_URL;
  const themeUrls = ids.map(id => `  <url>
    <loc>${new URL(`/theme/${id}`, site).href}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
`).join('');
  return { body: staticXml.replace('</urlset>', `${themeUrls}</urlset>`), complete: ids.length > 0 };
}

export async function handleSitemapRequest(request, response, options) {
  if (!cache || Date.now() - cache.at > CACHE_MS) {
    const { body, complete } = await buildSitemap(options);
    // 목록을 못 받았으면 담아 두지 않고, 예전 결과가 있으면 그걸 준다
    if (complete) cache = { at: Date.now(), body };
    else if (!cache) return send(request, response, body);
  }
  return send(request, response, cache.body);
}

function send(request, response, body) {
  response.statusCode = 200;
  response.setHeader('Content-Type', 'application/xml; charset=utf-8');
  response.setHeader('Cache-Control', 'public, max-age=3600');
  response.setHeader('Content-Length', Buffer.byteLength(body));
  response.end(request.method === 'HEAD' ? undefined : body);
}
