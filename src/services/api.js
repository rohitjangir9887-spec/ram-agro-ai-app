import { OFFLINE_SCAN_TEMPLATES, CROP_DISEASE_GUIDES } from '../data/agriData';

const BACKEND_KEY = 'ram_agro_backend_url';
const ADMIN_TOKEN_KEY = 'ram_agro_admin_token';

export function getBackendUrl() {
  return (localStorage.getItem(BACKEND_KEY) || '').trim().replace(/\/$/, '');
}

export function setBackendUrl(url) {
  localStorage.setItem(BACKEND_KEY, (url || '').trim().replace(/\/$/, ''));
}

export function getAdminToken() {
  return (sessionStorage.getItem(ADMIN_TOKEN_KEY) || '').trim();
}

export function setAdminToken(token) {
  if (!token) sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  else sessionStorage.setItem(ADMIN_TOKEN_KEY, token.trim());
}

export function apiPath(path) {
  const base = getBackendUrl();
  return base ? `${base}${path}` : path;
}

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

export async function checkBackendHealth() {
  try {
    const res = await fetch(apiPath('/api/health'));
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function scanPlantApi({ imageDataUrl, mode = 'auto', manualType = 'disease', crop = '', lang = 'hi', location = '' }) {
  if (getBackendUrl()) {
    try {
      const res = await fetch(apiPath('/api/scan'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl, mode, manualType, crop, lang, location }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.report) return json;
      }
    } catch {}
  }

  // Honest Offline ICAR Reference Guide when no live backend NIM is available
  const cat = manualType || 'disease';
  const baseTpl = OFFLINE_SCAN_TEMPLATES[cat] || OFFLINE_SCAN_TEMPLATES.disease;
  const cropSpecific = cat === 'disease' && crop && CROP_DISEASE_GUIDES[crop] ? CROP_DISEASE_GUIDES[crop] : null;
  const report = {
    commonName: crop || baseTpl.crop,
    scientificName: cropSpecific?.scientificName || '—',
    crop: crop || baseTpl.crop,
    category: cat,
    diseaseName: cropSpecific?.diseaseName || baseTpl.diseaseName,
    subtitle: `${crop || baseTpl.crop} • ऑफ़लाइन ICAR संदर्भ (लाइव AI से जुड़ा नहीं)`,
    symptoms: cropSpecific?.tips || baseTpl.tips,
    severity: baseTpl.severity || 'moderate',
    confidence: null, // Never fabricate confidence!
    nextSteps: cropSpecific?.tips || baseTpl.tips,
    natural: baseTpl.organic,
    conventional: cropSpecific?.chemical || baseTpl.chemical,
    citations: ['ICAR Crop Management Guide (Offline)'],
    location,
    imageUrl: imageDataUrl || '',
    source: 'offline_icar_guide',
  };
  return { ok: true, report, poweredBy: 'offline_icar_guide' };
}

export async function chatAiApi({ message, imageDataUrl = '', answerStyle = 'auto', lang = 'hi', location = '', signal }) {
  if (!getBackendUrl()) {
    return { ok: false, error: 'NO_BACKEND_URL' };
  }
  const res = await fetch(apiPath('/api/chat'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, imageDataUrl, answerStyle, lang, location }),
    signal,
  });
  return await res.json();
}

export async function fetchWithFallback(path, fallback) {
  if (!getBackendUrl()) return { items: fallback, source: 'cached' };
  try {
    const res = await fetch(apiPath(path));
    if (!res.ok) throw new Error('offline');
    const json = await res.json();
    return { items: json.items ?? fallback, source: json.source || 'live', updatedAt: json.updatedAt };
  } catch {
    return { items: fallback, source: 'cached' };
  }
}

export async function postJson(path, body) {
  if (!getBackendUrl()) return null;
  try {
    const res = await fetch(apiPath(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function adminFetch(path, options = {}) {
  const token = getAdminToken();
  const res = await fetch(apiPath(path), {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  return await res.json();
}

export function speakHindi(text, lang = 'hi', onDone) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onDone?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
    u.rate = 0.95;
    u.onend = () => onDone?.();
    u.onerror = () => onDone?.();
    window.speechSynthesis.speak(u);
  } catch {
    onDone?.();
  }
}

export function stopSpeaking() {
  try { window.speechSynthesis?.cancel(); } catch {}
}
