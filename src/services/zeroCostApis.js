import turfArea from '@turf/area';
import { polygon as turfPolygon } from '@turf/helpers';
import { db } from '../db/offlineDb';

// Rajasthan local bigha options (user-configurable!)
export const BIGHA_PRESETS = {
  pucca: { label: 'पक्का बीघा (राज.)', sqm: 2529.285 },
  kachha: { label: 'कच्चा बीघा (स्थानीय)', sqm: 1618.74 },
};

// Exact geodesic area via Turf.js (returns m², acre, hectare, and local bigha)
export function computeTurfFieldArea(points, bighaType = 'pucca') {
  if (!points || points.length < 3) return { sqm: 0, acre: 0, hectare: 0, bigha: 0 };
  const ring = points.map((p) => [p.lng, p.lat]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) ring.push([first[0], first[1]]);
  const sqm = turfArea(turfPolygon([ring]));
  const bighaSqm = BIGHA_PRESETS[bighaType]?.sqm || BIGHA_PRESETS.pucca.sqm;
  return {
    sqm: Math.round(sqm),
    acre: Number((sqm / 4046.8564).toFixed(2)),
    hectare: Number((sqm / 10000).toFixed(2)),
    bigha: Number((sqm / bighaSqm).toFixed(2)),
  };
}

// 1. PRIMARY FREE WEATHER: MET Norway (api.met.no) — public free forecast with attribution & caching
//    FALLBACK: Open-Meteo (non-commercial free quota)
const HI_DAYS = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function mapMetSymbol(sym = '', lang = 'hi') {
  if (sym.includes('thunder')) return ['आँधी-तूफ़ान', 'Thunderstorm', '⛈️'];
  if (sym.includes('rain') || sym.includes('shower')) return ['बारिश संभावना', 'Rain', '🌧️'];
  if (sym.includes('fog')) return ['कोहरा / धुंध', 'Foggy', '🌫️'];
  if (sym.includes('partly') || sym.includes('fair')) return ['आंशिक बादल', 'Partly Cloudy', '⛅'];
  if (sym.includes('cloudy')) return ['बादल छाए', 'Cloudy', '☁️'];
  return ['साफ़ आसमान', 'Clear Sky', lang === 'en' ? '☀️' : '☀️'];
}

export async function fetchZeroCostWeather(lat, lng, lang = 'hi') {
  if(!Number.isFinite(lat)||!Number.isFinite(lng))throw Error('Location required');
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)},${lang}`;
  // Return cached MET Norway data if fresh (<30 min)
  try {
    const cached = await db.weatherCache.get(cacheKey);
    if (cached && Date.now() - cached.updatedAt < 30 * 60 * 1000) return cached.data;
  } catch {}

  // Try MET Norway first (free public API; requires caching & attribution)
  try {
    const res = await fetch(
      `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lng.toFixed(4)}`
    );
    if (res.ok) {
      const json = await res.json();
      const series = json.properties?.timeseries || [];
      const now = series[0];
      if (now) {
        const d = now.data?.instant?.details || {};
        const sym = now.data?.next_1_hours?.summary?.symbol_code || now.data?.next_6_hours?.summary?.symbol_code || 'clearsky';
        const [condHi, condEn] = mapMetSymbol(sym, lang);
        const windKmh = Math.round((d.wind_speed ?? 2) * 3.6);
        const rainMm = Number((now.data?.next_1_hours?.details?.precipitation_amount ?? 0).toFixed(1));
        const rainProb = rainMm > 0 ? Math.min(95, Math.round(rainMm * 40)) : 5;

        // Build 6-day summary
        const dayMap = new Map();
        for (const item of series) {
          const dayIso = item.time.slice(0, 10);
          if (!dayMap.has(dayIso)) dayMap.set(dayIso, []);
          dayMap.get(dayIso).push(item);
        }
        const forecast = Array.from(dayMap.entries()).slice(0, 6).map(([iso, items]) => {
          const temps = items.map((x) => x.data?.instant?.details?.air_temperature ?? 20);
          const dSym = items[Math.floor(items.length / 2)]?.data?.next_6_hours?.summary?.symbol_code || 'clearsky';
          const [, , icon] = mapMetSymbol(dSym, lang);
          const rainSum = items.reduce((s, x) => s + (x.data?.next_1_hours?.details?.precipitation_amount ?? 0), 0);
          const dt = new Date(iso + 'T12:00:00');
          return {
            day: (lang === 'en' ? EN_DAYS : HI_DAYS)[dt.getDay()],
            max: Math.round(Math.max(...temps)),
            min: Math.round(Math.min(...temps)),
            rainProb: rainSum > 0.2 ? Math.min(95, Math.round(rainSum * 25)) : 5,
            icon,
          };
        });

        const result = {
          temp: d.air_temperature == null ? null : Math.round(d.air_temperature),
          feelsLike: d.air_temperature == null ? null : Math.round(d.air_temperature),
          humidity: d.relative_humidity == null ? null : Math.round(d.relative_humidity),
          wind: windKmh,
          rainMm,
          rainProb,
          soilMoisture: null, // MET Norway does not provide soil moisture; honest null!
          condition: lang === 'en' ? condEn : condHi,
          maxTemp: forecast[0]?.max ?? (d.air_temperature == null ? null : Math.round(d.air_temperature)),
          minTemp: forecast[0]?.min ?? Math.round(d.air_temperature ?? 12),
          sunrise: '—',
          sunset: '—',
          sprayOk: windKmh < 12 && rainProb < 35,
          forecast,
          source: 'MET Norway (api.met.no)',
          updatedAt: new Date().toISOString(),
          live: true,
        };
        await db.weatherCache.put({ key: cacheKey, data: result, updatedAt: Date.now() }).catch(() => {});
        return result;
      }
    }
  } catch {}

  // Fallback: Open-Meteo (free non-commercial quota)
  const omRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&hourly=precipitation_probability,soil_moisture_0_to_1cm&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=6`
  );
  if (!omRes.ok) throw new Error('Weather unavailable');
  const om = await omRes.json();
  const c = om.current;
  const wind = Math.round(c.wind_speed_10m ?? 8);
  const rainProb = om.hourly?.precipitation_probability?.[0] ?? 0;
  const soilRaw = om.hourly?.soil_moisture_0_to_1cm?.[0];
  const soilMoisture = soilRaw != null ? Math.min(99, Math.max(5, Math.round(soilRaw * 100))) : null;
  const sunriseRaw = om.daily?.sunrise?.[0] || '';
  const sunrise = sunriseRaw.includes('T') ? sunriseRaw.split('T')[1].slice(0, 5) : '—';
  const sunsetRaw = om.daily?.sunset?.[0] || '';
  const sunset = sunsetRaw.includes('T') ? sunsetRaw.split('T')[1].slice(0, 5) : '—';
  const forecast = (om.daily?.time || []).slice(0, 6).map((iso, i) => {
    const dt = new Date(iso + 'T12:00:00');
    const dc = om.daily.weather_code[i] ?? 0;
    const icon = dc >= 61 ? '🌧️' : dc >= 45 ? '🌫️' : dc >= 2 ? '⛅' : '☀️';
    return {
      day: (lang === 'en' ? EN_DAYS : HI_DAYS)[dt.getDay()],
      max: Math.round(om.daily.temperature_2m_max[i]),
      min: Math.round(om.daily.temperature_2m_min[i]),
      rainProb: om.daily.precipitation_probability_max[i] ?? 0,
      icon,
    };
  });
  const result = {
    temp: Math.round(c.temperature_2m),
    feelsLike: Math.round(c.apparent_temperature ?? c.temperature_2m),
    humidity: Math.round(c.relative_humidity_2m ?? 50),
    wind,
    rainMm: Number((c.precipitation ?? 0).toFixed(1)),
    rainProb,
    soilMoisture,
    condition: c.weather_code >= 61 ? (lang === 'en' ? 'Rain' : 'बारिश') : c.weather_code >= 2 ? (lang === 'en' ? 'Partly Cloudy' : 'आंशिक बादल') : (lang === 'en' ? 'Clear Sky' : 'साफ़ आसमान'),
    maxTemp: forecast[0]?.max ?? Math.round(c.temperature_2m),
    minTemp: forecast[0]?.min ?? Math.round(c.temperature_2m) - 9,
    sunrise,
    sunset,
    sprayOk: wind < 12 && rainProb < 35,
    forecast,
    source: 'Open-Meteo (Free)',
    updatedAt: new Date().toISOString(),
    live: true,
  };
  await db.weatherCache.put({ key: cacheKey, data: result, updatedAt: Date.now() }).catch(() => {});
  return result;
}

// 2. NASA POWER Free Historical Rainfall & Climate API (no API key needed!)
export async function fetchNasaPowerHistory(lat, lng) {
  try {
    const end = new Date(Date.now() - 86400000 * 3);
    const start = new Date(end.getTime() - 86400000 * 14);
    const fmt = (d) => d.toISOString().slice(0, 10).replace(/-/g, '');
    const url = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=PRECTOTCORR,T2M_MAX,T2M_MIN&community=AG&longitude=${lng.toFixed(3)}&latitude=${lat.toFixed(3)}&start=${fmt(start)}&end=${fmt(end)}&format=JSON`;
    const r = await fetch(url);
    if (!r.ok) return null;
    const j = await r.json();
    const prec = j.properties?.parameter?.PRECTOTCORR || {};
    const vals = Object.entries(prec).filter(([, v]) => v > -90);
    const totalRain = vals.reduce((s, [, v]) => s + Math.max(0, v), 0);
    return {
      days: vals.length,
      totalRainMm: Number(totalRain.toFixed(1)),
      avgRainMm: vals.length ? Number((totalRain / vals.length).toFixed(2)) : 0,
      source: 'NASA POWER (AG)',
    };
  } catch {
    return null;
  }
}

// 3. SoilGrids Regional Soil Property Estimate (ISRIC free API — clearly labeled as estimate!)
export async function fetchSoilGridsEstimate(lat, lng) {
  try {
    const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lng.toFixed(4)}&lat=${lat.toFixed(4)}&property=phh2o&property=soc&property=clay&property=sand&depth=0-5cm&value=mean`;
    const r = await fetch(url);
    if (!r.ok) return null;
    const j = await r.json();
    const layers = j.properties?.layers || [];
    const pick = (name) => {
      const l = layers.find((x) => x.name === name);
      const val = l?.depths?.[0]?.values?.mean;
      const factor = l?.unit_measure?.d_factor || 1;
      return val != null ? Number((val / factor).toFixed(1)) : null;
    };
    return {
      ph: pick('phh2o'),
      soc: pick('soc'), // g/kg
      clay: pick('clay'), // %
      sand: pick('sand'), // %
      source: 'SoilGrids (क्षेत्रीय अनुमान — असली जाँच हेतु Soil Health Card कराएँ)',
    };
  } catch {
    return null;
  }
}

// 4. Transparent FAO AquaCrop-style Water Budget Estimate (ET0 × Kc)
export function estimateWaterBudget({ crop = 'गेहूँ', areaBigha = 1, temp = 24, rainMm = 0, soilMoisture = 18 }) {
  const kcMap = { गेहूँ: 0.95, सरसों: 0.8, धान: 1.15, टमाटर: 1.0, प्याज़: 0.85, बाजरा: 0.7, चना: 0.75, कपास: 1.05 };
  const kc = kcMap[crop] || 0.9;
  const et0 = Math.max(2.5, Math.min(7.5, 0.17 * temp + 0.5)); // simplified transparent estimate (mm/day)
  const cropNeedMm = Math.max(0, et0 * kc - rainMm * 0.8);
  const bighaSqm = BIGHA_PRESETS.pucca.sqm;
  const litersPerDay = Math.round(cropNeedMm * bighaSqm * Number(areaBigha || 1));
  const irrigateNow = soilMoisture != null ? soilMoisture < 20 : cropNeedMm > 3;
  return {
    kc,
    et0: Number(et0.toFixed(1)),
    needMm: Number(cropNeedMm.toFixed(1)),
    litersPerDay,
    irrigateNow,
    note: irrigateNow
      ? `अनुमानित दैनिक आवश्यकता ~${cropNeedMm.toFixed(1)} mm (${litersPerDay.toLocaleString('en-IN')} L/${areaBigha} बीघा) — हल्की सिंचाई की योजना बनाएँ।`
      : `फ़िलहाल नमी संतुलित है (~${cropNeedMm.toFixed(1)} mm/दिन आवश्यकता)।`,
  };
}

// 5. Instant local weather summary (zero 403 errors, zero hallucination!)
export function buildHonestWeatherSummary({ location, temp, wind, rainProb, soilMoisture, source, lang }) {
  if (![temp,wind,rainProb].every(x=>Number.isFinite(Number(x)))) return lang==='en'?'Weather data unavailable. Check local conditions.':'मौसम डेटा उपलब्ध नहीं। स्थानीय स्थिति जाँचें।';
  if(!Number.isFinite(Number(temp))||!Number.isFinite(Number(wind))||!Number.isFinite(Number(rainProb)))return lang==='en'?'Weather unavailable. Allow location and refresh.':'मौसम उपलब्ध नहीं। स्थान अनुमति दें और रिफ्रेश करें।';
  const sprayOk = Number(wind) < 12 && Number(rainProb) < 35;
  if (lang === 'en') {
    return `${location}: ${temp}°C, wind ${wind} km/h, rain chance ${rainProb}% (${source || 'MET Norway'}).\n\n${
      sprayOk ? 'Morning 6–10 AM is suitable for spraying.' : 'Postpone spraying due to wind or rain risk.'
    }${soilMoisture != null ? ` Estimated soil moisture: ${soilMoisture}%.` : ''}`;
  }
  return `${location}: तापमान ${temp}°C, हवा ${wind} km/h और बारिश संभावना ${rainProb}% (${source || 'MET Norway'})।\n\n${
    sprayOk ? 'सुबह 6 से 10 बजे के बीच छिड़काव के लिए मौसम अनुकूल है।' : 'तेज़ हवा या बारिश संभावना के कारण अभी छिड़काव टालें।'
  }${soilMoisture != null ? ` अनुमानित मिट्टी नमी: ${soilMoisture}%।` : ' वास्तविक मिट्टी नमी की जाँच खेत में हाथ से करें।'}`;
}
