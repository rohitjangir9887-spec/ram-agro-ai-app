import {scanPrompt,scanResult,chatMessages,chatResult,validImage,validMode,modelCandidates} from '../shared/ai.js';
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
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
    if(url.pathname==='/api/health')return json({ok:true,app:'Ram Agro AI',mongo:env.DB?'connected':'not_configured',nvidia:env.NVIDIA_API_KEY?'configured':'unavailable',mandiApi:env.DATA_GOV_API_KEY?'configured':'unavailable'});
    if(url.pathname==='/api/admin/status'){
      const k=env.ADMIN_TOKEN||'',t=(request.headers.get('Authorization')||'').replace(/^Bearer /,'');
      const a=new TextEncoder().encode(k),b=new TextEncoder().encode(t);
      if(!k||a.length!==b.length||!crypto.subtle.timingSafeEqual(a,b))return json({ok:false},401);
      try{const reports=env.DB?await env.DB.prepare('SELECT COUNT(*) AS n FROM reports').first():null;const fields=env.DB?await env.DB.prepare('SELECT COUNT(*) AS n FROM plots').first():null;return json({ok:true,role:'admin',database:env.DB?'D1':'not configured',reports:reports?.n??null,fields:fields?.n??null,nvidia:env.NVIDIA_API_KEY?'configured':'unavailable',mandi:env.DATA_GOV_API_KEY?'configured':'unavailable'})}catch{return json({ok:false},503)}
    }
    if(['/api/scan','/api/chat'].includes(url.pathname)&&request.method==='POST'){
      if(!env.NVIDIA_API_KEY)return json({ok:false,error:'AI not configured'},503);
      try{const body=await request.json();if(body.imageDataUrl&&!validImage(body.imageDataUrl))return json({ok:false,error:'Invalid image'},400);
        const scan=url.pathname==='/api/scan',category=validMode(body.category);
        if(scan&&!validImage(body.imageDataUrl))return json({ok:false,error:'Image required'},400);
        if(!scan&&!String(body.message||'').trim())return json({ok:false,error:'Message required'},400);
        const model=scan||body.imageDataUrl?(env.NVIDIA_VISION_MODEL||'meta/llama-3.2-90b-vision-instruct'):(env.NVIDIA_MODEL||'meta/llama-3.3-70b-instruct');
        const messages=scan?[{role:'user',content:[{type:'text',text:scanPrompt(category,body.lang)},{type:'image_url',image_url:{url:body.imageDataUrl}}]}]:chatMessages(body);
        for(const candidate of modelCandidates(model,scan||body.imageDataUrl?env.NVIDIA_VISION_FALLBACK_MODELS:env.NVIDIA_FALLBACK_MODELS)){try{const response=await fetch('https://integrate.api.nvidia.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+env.NVIDIA_API_KEY},body:JSON.stringify({model:candidate,messages,max_tokens:1600,temperature:.25})});
        if(!response.ok)continue;
        const raw=(await response.json())?.choices?.[0]?.message?.content;if(!raw)continue;
        const result=scan?scanResult(raw,category,candidate,body.location):chatResult(raw,candidate);if(result)return json(result);}catch{}}return json({ok:false,error:'Inference unavailable'},502);
      }catch{return json({ok:false,error:'AI unavailable'},502)}
    }

    if (url.pathname === '/api/weather') {
      const lat = url.searchParams.get('lat');
      const lon = url.searchParams.get('lon');
      if(lat===null||lon===null||!Number.isFinite(Number(lat))||!Number.isFinite(Number(lon)))return json({ok:false,error:'Location required'},400);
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
      if(!r.ok)return json({ok:false,items:[],source:'unavailable'},502);
      const data=await r.json();return json({ok:true,source:'data.gov.in',items:(data.records||[]).filter(rec=>Number(rec.modal_price)>0).map((rec,i)=>({id:'gov_'+i,commodity:rec.commodity,market:rec.market||rec.district,date:rec.arrival_date,price:Number(rec.modal_price),change:null,unit:'Q'}))});
    }

    return json({ok:false,error:'Not found'},404);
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
