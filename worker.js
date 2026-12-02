export default {
  async fetch(request, env) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept, TRON-PRO-API-KEY',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    try {
      const url = new URL(request.url);
      const targetUrl = 'https://api.trongrid.io' + url.pathname + url.search;

      const proxyHeaders = new Headers();
      proxyHeaders.set('Accept', 'application/json');
      if (request.headers.get('Content-Type')) {
        proxyHeaders.set('Content-Type', request.headers.get('Content-Type'));
      }
      if (env.TRONGRID_API_KEY) {
        proxyHeaders.set('TRON-PRO-API-KEY', env.TRONGRID_API_KEY);
      }

      const init = {
        method: request.method,
        headers: proxyHeaders,
      };

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        init.body = await request.text();
      }

      const response = await fetch(targetUrl, init);
      const responseBody = await response.text();

      return new Response(responseBody, {
        status: response.status,
        headers: {
          ...corsHeaders,
          'Content-Type': response.headers.get('Content-Type') || 'application/json',
        },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  },
};
