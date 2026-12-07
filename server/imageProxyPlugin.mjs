import { handleImageProxyRequest } from './imageProxyHandler.mjs';

export function imageProxyPlugin() {
  const middleware = (request, response, next) => {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname !== '/api/image-proxy') return next();
    return handleImageProxyRequest(request, response);
  };

  return {
    name: 'review-image-proxy',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
