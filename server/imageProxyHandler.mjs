import { fetchAllowedImage, ImageProxyError, normalizeImageUrl } from './imageProxy.mjs';

export async function handleImageProxyRequest(request, response) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");

  const sendError = (statusCode, message) => {
    const body = JSON.stringify({ message });
    response.statusCode = statusCode;
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Content-Length', Buffer.byteLength(body));
    response.end(request.method === 'HEAD' ? undefined : body);
  };

  if (!['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    sendError(405, 'Method Not Allowed');
    return;
  }

  try {
    const requestUrl = new URL(request.url, 'http://localhost');
    const imageUrl = normalizeImageUrl(request.query?.url) ?? requestUrl.searchParams.get('url');
    const image = await fetchAllowedImage(imageUrl);
    response.statusCode = 200;
    response.setHeader('Cache-Control', image.cacheControl);
    response.setHeader('Content-Type', image.contentType);
    response.setHeader('Content-Length', image.buffer.byteLength);
    if (image.etag) response.setHeader('ETag', image.etag);
    if (image.lastModified) response.setHeader('Last-Modified', image.lastModified);
    response.end(request.method === 'HEAD' ? undefined : image.buffer);
  } catch (error) {
    if (error instanceof ImageProxyError) {
      sendError(error.statusCode, error.message);
    } else {
      const isTimeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      sendError(isTimeout ? 504 : 502, isTimeout ? 'Upstream image request timed out.' : 'Upstream image request failed.');
    }
  }
}
