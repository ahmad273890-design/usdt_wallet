export default {
  async fetch(request, env, ctx) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept, TRON-PRO-API-KEY',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);

    // Dynamic Fee Configuration Endpoint (Controllable from Cloudflare)
    if (url.pathname === '/api/fee-config') {
      const feeConfig = {
        feePercent: env.FEE_PERCENT ? parseFloat(env.FEE_PERCENT) : 0.005, // 0.5%
        minFee: env.MIN_FEE ? parseFloat(env.MIN_FEE) : 0.50,             // الحد الأدنى 0.50 USDT
        maxFee: env.MAX_FEE ? parseFloat(env.MAX_FEE) : 25.00,            // الحد الأقصى 25.00 USDT
        feeAddress: env.FEE_ADDRESS || '',                                // عنوان محفظتك لاستلام العمولات (اختياري)
      };

      return new Response(JSON.stringify(feeConfig), {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=60',
        },
      });
    }

    const targetUrl = 'https://api.trongrid.io' + url.pathname + url.search;

    // Smart 5-second cache for GET requests to prevent HTTP 429 rate limits
    if (request.method === 'GET') {
      const cache = caches.default;
      const cacheKey = new Request(targetUrl, { method: 'GET' });
      const cachedResponse = await cache.match(cacheKey);
      if (cachedResponse) {
        return cachedResponse;
      }

      const proxyHeaders = new Headers({ 'Accept': 'application/json' });
      if (env.TRONGRID_API_KEY) {
        proxyHeaders.set('TRON-PRO-API-KEY', env.TRONGRID_API_KEY);
      }

      const response = await fetch(targetUrl, { method: 'GET', headers: proxyHeaders });
      const body = await response.text();

      const finalResponse = new Response(body, {
        status: response.status,
        headers: {
          ...corsHeaders,
          'Content-Type': response.headers.get('Content-Type') || 'application/json',
          'Cache-Control': response.ok ? 'public, max-age=5' : 'no-store',
        },
      });

      if (response.ok) {
        ctx.waitUntil(cache.put(cacheKey, finalResponse.clone()));
      }
      return finalResponse;
    }

    // Handle POST requests (Broadcasting transactions)
    try {
      const proxyHeaders = new Headers({ 'Accept': 'application/json' });
      if (request.headers.get('Content-Type')) {
        proxyHeaders.set('Content-Type', request.headers.get('Content-Type'));
      }
      if (env.TRONGRID_API_KEY) {
        proxyHeaders.set('TRON-PRO-API-KEY', env.TRONGRID_API_KEY);
      }

      const response = await fetch(targetUrl, {
        method: request.method,
        headers: proxyHeaders,
        body: await request.text(),
      });

      return new Response(await response.text(), {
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
