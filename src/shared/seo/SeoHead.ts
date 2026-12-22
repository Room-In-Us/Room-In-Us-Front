import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { DEFAULT_SEO, getSeoForPath } from './seoConfig';

function upsertMeta(selector: string, attributes: Record<string, string>): void {
  let element = document.head.querySelector(selector);

  if (!element) {
    element = document.createElement('meta');
    document.head.appendChild(element);
  }

  Object.entries(attributes).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      element.setAttribute(key, value);
    }
  });
}

function upsertLink(selector: string, attributes: Record<string, string>): void {
  let element = document.head.querySelector(selector);

  if (!element) {
    element = document.createElement('link');
    document.head.appendChild(element);
  }

  Object.entries(attributes).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      element.setAttribute(key, value);
    }
  });
}

function SeoHead(): null {
  const location = useLocation();

  useEffect(() => {
    // dev 사이트는 검색엔진 색인에서 뺀다. 서버는 앞단 nginx 때문에 접속 주소를 몰라서 브라우저에서 판단한다 (#594)
    const devRobots = /^dev\./i.test(globalThis.location?.hostname ?? '') ? 'noindex, nofollow' : null;
    if (devRobots) upsertMeta('meta[name="robots"]', { name: 'robots', content: devRobots });

    const serverPreview = document.head.querySelector('meta[name="room-in-us:share-preview"]');
    if (serverPreview?.getAttribute('content') === location.pathname) return;
    serverPreview?.remove();

    const seo = getSeoForPath(location.pathname);
    const title = seo.title || DEFAULT_SEO.title;
    const description = seo.description || DEFAULT_SEO.description;
    const image = seo.image || DEFAULT_SEO.image;

    document.title = title;

    upsertMeta('meta[name="description"]', { name: 'description', content: description });
    upsertMeta('meta[name="robots"]', { name: 'robots', content: devRobots ?? seo.robots });

    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: seo.ogType });
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: 'Room-In-Us' });
    upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: 'ko_KR' });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: seo.url });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image });
    upsertMeta('meta[property="og:image:width"]', { property: 'og:image:width', content: '1200' });
    upsertMeta('meta[property="og:image:height"]', { property: 'og:image:height', content: '630' });

    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image });

    upsertLink('link[rel="canonical"]', { rel: 'canonical', href: seo.canonicalUrl });
  }, [location.pathname]);

  return null;
}

export default SeoHead;
