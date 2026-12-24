import { OFFLINE_SCAN_TEMPLATES, CROP_DISEASE_GUIDES } from '../data/agriData';

const BACKEND_KEY = 'ram_agro_backend_url';
const NIM_KEY = 'ram_agro_nim_key';
const NIM_MODEL_KEY = 'ram_agro_nim_model';

export function getBackendUrl() {
  return (localStorage.getItem(BACKEND_KEY) || '').trim().replace(/\/$/, '');
}

export function setBackendUrl(url) {
  localStorage.setItem(BACKEND_KEY, (url || '').trim().replace(/\/$/, ''));
}

export function getNimConfig() {
  return {
    apiKey: (localStorage.getItem(NIM_KEY) || '').trim(),
    model: (localStorage.getItem(NIM_MODEL_KEY) || 'nvidia/nemotron-nano-12b-v2-vl').trim(),
  };
}

export function setNimConfig({ apiKey, model }) {
  if (apiKey !== undefined) localStorage.setItem(NIM_KEY, (apiKey || '').trim());
  if (model !== undefined) localStorage.setItem(NIM_MODEL_KEY, (model || 'nvidia/nemotron-nano-12b-v2-vl').trim());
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

// Crop-First Offline/Proxy Plant Scan (honest labels, zero fake confidence %)
export async function scanPlantApi({ imageDataUrl, category = 'disease', crop = '', lang = 'hi', location = 'राजस्थान' }) {
  // Optional dev/test backend proxy (only used if user configured a live Backend URL)
  if (getBackendUrl()) {
    try {
      const res = await fetch(apiPath('/api/scan'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl, category, crop, lang, location }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.report && json.poweredBy && !json.poweredBy.includes('demo')) return json;
      }
    } catch {}
  }

  // Honest Crop-Aware ICAR Offline Reference Fallback (never shows Tomato disease for Wheat!)
  const baseTpl = OFFLINE_SCAN_TEMPLATES[category] || OFFLINE_SCAN_TEMPLATES.disease;
  const cropSpecific = category === 'disease' && crop && CROP_DISEASE_GUIDES[crop] ? CROP_DISEASE_GUIDES[crop] : null;
  const report = {
    ...baseTpl,
    ...(cropSpecific || {}),
    crop: crop || baseTpl.crop,
    subtitle: `${crop || baseTpl.crop} • ऑफ़लाइन ICAR संदर्भ (पुष्टि ज़रूरी)`,
    location,
    imageUrl: imageDataUrl || '',
    source: 'offline_icar_guide',
  };
  return { ok: true, report, poweredBy: 'offline_icar_guide' };
}

export async function fetchWithFallback(path, fallback) {
  try {
    const res = await fetch(apiPath(path));
    if (res.ok) {
      const j = await res.json();
      if (j.ok && j.items) return j;
    }
  } catch {}
  return { ok: true, items: fallback, source: 'offline' };
}

export async function postJson(path, body) {
  try {
    const res = await fetch(apiPath(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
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
