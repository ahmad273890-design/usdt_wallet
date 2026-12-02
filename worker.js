export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Accept',
        },
      });
    }

    const url = new URL(request.url);
    const targetUrl = 'https://api.trongrid.io' + url.pathname + url.search;

    const proxyHeaders = new Headers(request.headers);
    proxyHeaders.delete('host');
    if (env.TRONGRID_API_KEY) {
      proxyHeaders.set('TRON-PRO-API-KEY', env.TRONGRID_API_KEY);
    }

    const response = await fetch(targetUrl, {
      method: request.method,
      headers: proxyHeaders,
      body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : null,
    });

    const newHeaders = new Headers(response.headers);
    newHeaders.set('Access-Control-Allow-Origin', '*');

    return new Response(response.body, {
      status: response.status,
      headers: newHeaders,
    });
  },
};
