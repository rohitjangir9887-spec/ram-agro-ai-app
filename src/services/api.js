
const BACKEND_KEY = 'ram_agro_backend_url';
// Server owns provider credentials. Clear obsolete client-side storage.
try{localStorage.removeItem('ram_agro_nim_key');localStorage.removeItem('ram_agro_nim_model')}catch{}
export function getBackendUrl() {
  return (localStorage.getItem(BACKEND_KEY) || (window.Capacitor?.isNativePlatform?.() ? (import.meta.env.VITE_API_BASE || 'https://ram-agro-ai-app.vercel.app') : (import.meta.env.VITE_API_BASE || ''))).trim().replace(/\/$/, '');
}

export function setBackendUrl(url) {
  localStorage.setItem(BACKEND_KEY, (url || '').trim().replace(/\/$/, ''));
}

function apiPath(path) {
  const base = getBackendUrl();
  return base ? `${base}${path}` : path;
}

// 100% Free Nominatim Reverse Geocoding
export async function reverseGeocode(lat, lng, lang = 'hi') {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=${lang === 'en' ? 'en' : 'hi'}`
    );
    if (!res.ok) return null;
    const j = await res.json();
    const a = j.address || {};
    const village = a.village || a.suburb || a.town || a.city_district || a.city;
    const district = a.county || a.state_district || a.state;
    if (village && district) return `${village}, ${district}`;
    return village || district || null;
  } catch {
    return null;
  }
}

// 100% Free RainViewer Live Rain Radar Tiles
export async function fetchRainViewerTileUrl() {
  try {
    const r = await fetch('https://api.rainviewer.com/public/weather-maps.json');
    if (!r.ok) return null;
    const j = await r.json();
    const past = j.radar?.past || [];
    const latest = past[past.length - 1];
    if (!latest) return null;
    return `${j.host}${latest.path}/256/{z}/{x}/{y}/2/1_1.png`;
  } catch {
    return null;
  }
}

// Backend Health Check (Cloudflare Worker / D1 or optional Dev Server)
export async function checkBackendHealth() {
  try {
    const res = await fetch(apiPath('/api/health'));
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// Scan only actual images. No reference diagnosis on failure.
export async function scanPlantApi({imageDataUrl,category='auto',crop='',lang='hi',location=''}) {
 if (!imageDataUrl?.startsWith('data:image/')) return null;
 // Vercel functions have a request-body limit; retain HD where possible.
 if(imageDataUrl.length>3_900_000){try{imageDataUrl=await fitImageForUpload(imageDataUrl)}catch{return null}}
 const result=await postJson('/api/scan',{imageDataUrl,category,crop,lang,location});
 if (!result?.ok || !result.report || !result.poweredBy || /demo|offline|fallback/i.test(result.poweredBy)) return null;
 return result;
}

export async function adminStatus(token) {
 const res=await fetch(apiPath('/api/admin/status'),{headers:{Authorization:'Bearer '+token},cache:'no-store'});
 if(!res.ok)throw Error('Unauthorized or unavailable');
 const data=await res.json();if(!data.ok||data.role!=='admin')throw Error('Unauthorized');
 return data;
}

export async function fetchWithFallback(path, fallback) {
  try {
    const res = await fetch(apiPath(path));
    if (res.ok) {
      const j = await res.json();
      if (j.ok && Array.isArray(j.items)) return j;
      if (path.startsWith('/api/mandi') && Array.isArray(j.records)) return {ok:true,source:'data.gov.in',items:j.records.filter(r=>Number(r.modal_price)>0).map((r,i)=>({id:'gov_'+i,commodity:r.commodity,market:r.market||r.district,price:Number(r.modal_price),date:r.arrival_date,unit:'Q',change:null}))};
    }
  } catch {}
  return { ok: true, items: fallback, source: 'offline' };
}

async function fitImageForUpload(data) {
 const bitmap=await createImageBitmap(await (await fetch(data)).blob());
 const canvas=document.createElement('canvas'),scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));
 canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 let q=.92,result=canvas.toDataURL('image/jpeg',q);
 while(result.length>3_900_000&&q>.5){q-=.08;result=canvas.toDataURL('image/jpeg',q)}
 if(result.length>3_900_000)throw Error('Image too large');return result;
}
export async function postJson(path, body, signal) {
  try {
    if(body?.imageDataUrl?.length>3_900_000)body={...body,imageDataUrl:await fitImageForUpload(body.imageDataUrl)};
    const res = await fetch(apiPath(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal,
    });
    if (res.ok) return await res.json();
  } catch {}
  return null;
}

// Built-in Free Web Speech Hindi Text-to-Speech
export function speakHindi(text, lang = 'hi', onEnd) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
  u.rate = 0.96;
  if (onEnd) u.onend = onEnd;
  try {
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
