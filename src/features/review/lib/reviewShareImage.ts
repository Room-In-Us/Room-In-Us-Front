import { toBlob } from 'html-to-image';

const SHARE_IMAGE_SIZE = 1080;
const IMAGE_TIMEOUT_MS = 15_000;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

export function toProxyImageUrl(imageUrl: string): string {
  if (!imageUrl || imageUrl.startsWith('blob:') || imageUrl.startsWith('data:')) return imageUrl;

  try {
    const url = new URL(imageUrl, window.location.href);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin === window.location.origin) return imageUrl;
    return `/api/image-proxy?url=${encodeURIComponent(url.href)}`;
  } catch {
    return imageUrl;
  }
}

function imageCandidates(imageUrl: string): string[] {
  const url = new URL(imageUrl, window.location.href);
  const originalUrl = url.origin === window.location.origin && url.pathname === '/api/image-proxy'
    ? url.searchParams.get('url')
    : null;

  return [...new Set(originalUrl
    ? [imageUrl, originalUrl]
    : [toProxyImageUrl(imageUrl), imageUrl])];
}

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('REVIEW_IMAGE_UNAVAILABLE'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

async function fetchImage(imageUrl: string, isCurrent: () => boolean): Promise<string> {
  if (imageUrl.startsWith('data:image/')) return imageUrl;

  for (const candidate of imageCandidates(imageUrl)) {
    if (!isCurrent()) throw new Error('REVIEW_IMAGE_UNAVAILABLE');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), IMAGE_TIMEOUT_MS);
    try {
      // 원본 URL의 서명·토큰·쿼리는 그대로 유지하고, 외부 서버에는 인증 정보를 보내지 않는다.
      const response = await fetch(candidate, {
        mode: 'cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!response.ok) continue;
      const blob = await response.blob();
      // 크기 제한은 외부 이미지에만. 내 기기에서 고른 사진(blob:)은 고화소 원본도 그대로 쓴다 (#538)
      const tooLarge = blob.size > MAX_IMAGE_BYTES && !candidate.startsWith('blob:');
      if (!blob.type.startsWith('image/') || !blob.size || tooLarge) continue;
      return await readBlob(blob);
    } catch {
      // 프록시가 실패해도 CORS를 허용하는 원본 이미지는 직접 읽을 수 있다.
    } finally {
      window.clearTimeout(timer);
    }
  }

  throw new Error('REVIEW_IMAGE_UNAVAILABLE');
}

function waitForImage(image: HTMLImageElement): Promise<void> {
  return new Promise((resolve, reject) => {
    const finish = (error?: Error) => {
      window.clearTimeout(timer);
      image.removeEventListener('load', loaded);
      image.removeEventListener('error', failed);
      if (error) reject(error); else resolve();
    };
    const loaded = () => {
      if (image.decode) image.decode().then(() => finish(), failed);
      else finish();
    };
    const failed = () => finish(new Error('REVIEW_IMAGE_UNAVAILABLE'));
    const timer = window.setTimeout(failed, IMAGE_TIMEOUT_MS);
    image.addEventListener('load', loaded, { once: true });
    image.addEventListener('error', failed, { once: true });
    if (image.complete) {
      if (image.naturalWidth > 0) loaded(); else failed();
    }
  });
}

function nextFrame(): Promise<void> {
  return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

export async function exportReviewImage(node: HTMLDivElement, isCurrent: () => boolean): Promise<Blob | null> {
  if (document.fonts?.ready) await document.fonts.ready;
  if (!isCurrent()) return null;

  const images = Array.from(node.querySelectorAll('img'));
  const resources = new Map<string, Promise<string>>();
  const dataUrls = await Promise.all(images.map(image => {
    const source = image.currentSrc || image.src;
    if (!resources.has(source)) resources.set(source, fetchImage(source, isCurrent));
    return resources.get(source)!;
  }));
  if (!isCurrent()) return null;

  // 화면의 미리보기는 건드리지 않고, 모든 사진을 내장한 복사본만 PNG로 변환한다.
  const snapshot = node.cloneNode(true) as HTMLDivElement;
  snapshot.style.width = '100%';
  const snapshotImages = Array.from(snapshot.querySelectorAll('img'));
  snapshotImages.forEach((image, index) => {
    image.removeAttribute('srcset');
    image.removeAttribute('crossorigin');
    image.loading = 'eager';
    // 사파리는 SVG 안 사진을 뒤늦게 디코딩해서 첫 변환에 사진이 빠진다. 그리는 시점에 바로 디코딩하게 한다.
    image.decoding = 'sync';
    image.src = dataUrls[index];
  });

  const container = document.createElement('div');
  container.setAttribute('aria-hidden', 'true');
  container.inert = true;
  container.style.cssText = `position:fixed;left:-10000px;top:0;width:${node.getBoundingClientRect().width}px;pointer-events:none;`;
  container.appendChild(snapshot);
  (node.parentElement || document.body).appendChild(container);

  try {
    await Promise.all(snapshotImages.map(waitForImage));
    await nextFrame();
    if (!isCurrent()) return null;
    const blob = await toBlob(snapshot, {
      cacheBust: false,
      includeQueryParams: true,
      canvasWidth: SHARE_IMAGE_SIZE,
      canvasHeight: SHARE_IMAGE_SIZE,
      pixelRatio: 1,
    });
    if (!isCurrent()) return null;
    if (!blob) throw new Error('이미지 변환에 실패했습니다.');
    return blob;
  } finally {
    container.remove();
  }
}
