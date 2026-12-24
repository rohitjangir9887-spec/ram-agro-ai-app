/**
 * Ram Agro AI — ₹0 Free Cloudflare Worker Proxy & Cron Cache
 * Supports:
 *  - MET Norway free weather proxy (with compliant User-Agent + D1 cache)
 *  - Pl@ntNet free 500/day shared quota proxy (PLANTNET_API_KEY secret)
 *  - AGMARKNET OGD data.gov.in mandi proxy (DATA_GOV_API_KEY secret)
 *  - Daily Cron trigger for updating mandi cache
 * Note: NVIDIA NIM is strictly DEV/TEST only (not licensed for production farmer use).
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    if (url.pathname === '/api/weather') {
      const lat = url.searchParams.get('lat') || '26.9124';
      const lon = url.searchParams.get('lon') || '75.7873';
      const key = `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
      if (env.DB) {
        try {
          const cached = await env.DB.prepare('SELECT payload_json, updated_at FROM weather_cache WHERE cache_key = ?').bind(key).first();
          if (cached && Date.now() - Number(cached.updated_at) < 30 * 60 * 1000) {
            return new Response(cached.payload_json, { status: 200, headers: { ...cors, 'Content-Type': 'application/json', 'X-Cache': 'HIT' } });
          }
        } catch {}
      }
      const metRes = await fetch(
        `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`,
        { headers: { 'User-Agent': 'RamAgroAI/1.0 (https://ramagro.ai; free-farmer-app)' } }
      );
      const body = await metRes.text();
      if (metRes.ok && env.DB) {
        await env.DB.prepare('INSERT OR REPLACE INTO weather_cache (cache_key, payload_json, updated_at) VALUES (?, ?, ?)')
          .bind(key, body, Date.now())
          .run()
          .catch(() => {});
      }
      return new Response(body, { status: metRes.status, headers: { ...cors, 'Content-Type': 'application/json', 'X-Cache': 'MISS' } });
    }

    if (url.pathname === '/api/plantnet' && request.method === 'POST') {
      if (!env.PLANTNET_API_KEY) {
        return new Response(JSON.stringify({ ok: false, error: 'PLANTNET_API_KEY not set' }), { status: 501, headers: { ...cors, 'Content-Type': 'application/json' } });
      }
      const form = await request.formData();
      const pnRes = await fetch(
        `https://my-api.plantnet.org/v2/identify/all?api-key=${encodeURIComponent(env.PLANTNET_API_KEY)}`,
        { method: 'POST', body: form }
      );
      return new Response(await pnRes.text(), { status: pnRes.status, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    if (url.pathname === '/api/mandi') {
      const state = url.searchParams.get('state') || 'Rajasthan';
      if (!env.DATA_GOV_API_KEY) {
        return new Response(JSON.stringify({ ok: false, source: 'missing_key' }), { headers: { ...cors, 'Content-Type': 'application/json' } });
      }
      const ogd = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${encodeURIComponent(env.DATA_GOV_API_KEY)}&format=json&limit=30&filters[state]=${encodeURIComponent(state)}`;
      const r = await fetch(ogd);
      return new Response(await r.text(), { status: r.status, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ ok: true, app: 'Ram Agro AI Worker (₹0-first)' }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  },
  async scheduled(_event, env) {
    // Daily cron refresh hook for AGMARKNET mandi rates into D1
    if (env.DATA_GOV_API_KEY && env.DB) {
      try {
        const ogd = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${encodeURIComponent(env.DATA_GOV_API_KEY)}&format=json&limit=30&filters[state]=Rajasthan`;
        const j = await fetch(ogd).then((r) => r.json());
        for (const rec of j.records || []) {
          const id = `${rec.market}_${rec.commodity}`;
          await env.DB.prepare('INSERT OR REPLACE INTO mandi_cache (id, commodity, market, state, modal_price, arrival_date, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
            .bind(id, rec.commodity, rec.market, rec.state, Number(rec.modal_price || 0), rec.arrival_date, Date.now())
            .run();
        }
      } catch {}
    }
  },
};
