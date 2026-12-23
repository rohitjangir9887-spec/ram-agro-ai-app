import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import {
  ScanReport,
  CommunityPost,
  FertilizerToken,
  SavedField,
  ChatMessage,
} from './models.js';
import {
  MANDI_FALLBACK,
  MARKETPLACE_PRODUCTS,
  DEALERS_LIST,
  GOVT_SCHEMES,
  ARTICLES_NEWS,
  INITIAL_COMMUNITY_POSTS,
  INITIAL_REPORTS,
  SCAN_FALLBACKS,
} from './seedData.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 8787);
const MONGODB_URI = (process.env.MONGODB_URI || '').trim();
const NVIDIA_API_KEY = (process.env.NVIDIA_API_KEY || '').trim();
const NVIDIA_BASE_URL = (process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1').replace(/\/$/, '');
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || 'meta/llama-3.3-70b-instruct';
const NVIDIA_VISION_MODEL = process.env.NVIDIA_VISION_MODEL || 'meta/llama-3.2-90b-vision-instruct';
const DATA_GOV_API_KEY = (process.env.DATA_GOV_API_KEY || '').trim();

app.use(cors());
app.use(express.json({ limit: '12mb' }));

// Graceful in-memory fallback when MongoDB URI isn't connected yet
let mongoConnected = false;
const memReports = [...INITIAL_REPORTS];
const memPosts = [...INITIAL_COMMUNITY_POSTS];
const memTokens = [];
const memFields = [];

async function connectMongo() {
  if (!MONGODB_URI) {
    console.log('[MongoDB] MONGODB_URI not set — running with in-memory fallback.');
    return;
  }
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 6000 });
    mongoConnected = true;
    console.log('[MongoDB] Connected successfully!');
  } catch (err) {
    mongoConnected = false;
    console.error('[MongoDB] Connection failed, using fallback:', err.message);
  }
}

async function callNvidiaNIM({ messages, model = NVIDIA_MODEL, temperature = 0.35, maxTokens = 900 }) {
  if (!NVIDIA_API_KEY) return null;
  const res = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${NVIDIA_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`NVIDIA NIM HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || '';
}

function safeJsonParse(raw) {
  try {
    const cleaned = raw.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    return JSON.parse(match ? match[0] : cleaned);
  } catch {
    return null;
  }
}

// ---------- Health & Live Connection Status ----------
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: 'Ram Agro AI',
    mongo: mongoConnected ? 'connected' : MONGODB_URI ? 'error' : 'not_configured',
    nvidia: NVIDIA_API_KEY ? 'configured' : 'not_configured',
    nvidiaModel: NVIDIA_MODEL,
    nvidiaVisionModel: NVIDIA_VISION_MODEL,
    mandiApi: DATA_GOV_API_KEY ? 'configured' : 'public_fallback',
    freeTools: ['Open-Meteo Weather & Soil', 'OpenStreetMap + Leaflet', 'RainViewer Radar', 'Nominatim Geocode', 'Web Speech Hindi TTS'],
  });
});

// ---------- 1. Plant Scan (NVIDIA NIM Vision + Fallback) ----------
app.post('/api/scan', async (req, res) => {
  const { imageDataUrl, category = 'disease', lang = 'hi', location = 'जयपुर, राजस्थान' } = req.body || {};
  const fallback = { ...SCAN_FALLBACKS[category] || SCAN_FALLBACKS.disease, location, source: 'demo_fallback' };

  if (!NVIDIA_API_KEY || !imageDataUrl) {
    return res.json({ ok: true, report: fallback, poweredBy: 'demo_fallback' });
  }

  try {
    const prompt = `You are an expert Indian agronomist for Ram Agro AI. Analyze this plant/crop photo for category "${category}".
Reply ONLY in valid JSON (no markdown fences) with exact keys:
{
  "crop": "Hindi crop name",
  "category": "${category}",
  "diseaseName": "Hindi common name (English name)",
  "diseaseNameEn": "English name",
  "subtitle": "Short Hindi type and 1-line summary",
  "severity": "low" | "moderate" | "high",
  "confidence": 85-98,
  "chemical": { "name": "Medicine name & formulation", "type": "Hindi type", "amount": "e.g. 40 ग्राम", "perUnit": "15L टंकी", "timing": "6–9 सुबह", "repeat": "10 दिन" },
  "organic": { "name": "Organic/desi remedy", "type": "जैविक उपाय", "amount": "e.g. 50 ml", "perUnit": "15L टंकी", "timing": "शाम 5 बजे", "repeat": "7 दिन" },
  "tips": ["Hindi tip 1", "Hindi tip 2", "Hindi tip 3"]
}
Primary language: ${lang === 'en' ? 'English' : 'Simple Hindi (Devanagari)'}.`;

    const content = await callNvidiaNIM({
      model: NVIDIA_VISION_MODEL,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageDataUrl } },
          ],
        },
      ],
      temperature: 0.25,
      maxTokens: 700,
    });

    const parsed = safeJsonParse(content);
    if (!parsed || !parsed.diseaseName) {
      return res.json({ ok: true, report: fallback, poweredBy: 'demo_fallback' });
    }
    const report = { ...parsed, location, source: 'nvidia_nim' };
    return res.json({ ok: true, report, poweredBy: NVIDIA_VISION_MODEL });
  } catch (err) {
    console.error('[Scan NVIDIA Error]', err.message);
    return res.json({ ok: true, report: fallback, poweredBy: 'demo_fallback', warning: err.message });
  }
});

// ---------- 2. AgriGPT Chatbot (NVIDIA NIM + MongoDB history) ----------
app.post('/api/chat', async (req, res) => {
  const { message, lang = 'hi', location = 'राजस्थान', sessionId = 'default' } = req.body || {};
  if (!message || !String(message).trim()) {
    return res.status(400).json({ ok: false, error: 'Message required' });
  }

  let reply = '';
  let source = 'demo_fallback';

  if (NVIDIA_API_KEY) {
    try {
      const system =
        lang === 'en'
          ? `You are AgriGPT inside Ram Agro AI, a practical farming advisor for Indian farmers (near ${location}). Give short, clear, actionable advice (dose per 15L pump, timing, organic + chemical options). Use bullet points.`
          : `आप Ram Agro AI के "एग्रीजीपीटी" कृषि सलाहकार हैं (क्षेत्र: ${location})। भारतीय किसानों को सरल, सीधी और व्यावहारिक हिंदी में जवाब दें — 15 लीटर टंकी की सही मात्रा, छिड़काव का समय, जैविक और रासायनिक दोनों विकल्प छोटे पॉइंट्स में बताएँ।`;
      reply = await callNvidiaNIM({
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: String(message).trim() },
        ],
        model: NVIDIA_MODEL,
        temperature: 0.4,
        maxTokens: 550,
      });
      source = NVIDIA_MODEL;
    } catch (err) {
      console.error('[Chat NVIDIA Error]', err.message);
    }
  }

  if (!reply) {
    const q = String(message).toLowerCase();
    if (q.includes('यूरिया') || q.includes('खाद') || q.includes('urea')) {
      reply = '• गेहूँ/धान में पहली सिंचाई पर नैनो यूरिया (50 ml / 15L टंकी) या दानेदार यूरिया (45 kg / एकड़) डालें।\n• सटीक मात्रा के लिए ऐप का उर्वरक कैलकुलेटर खोलें। (स्रोत: ICAR / KCC)';
    } else if (q.includes('माहू') || q.includes('कीट') || q.includes('aphid')) {
      reply = '• जैविक उपाय: नीम तेल 10000 PPM (45 ml / 15L टंकी) शाम 5 बजे स्प्रे करें।\n• रासायनिक उपाय: इमिडाक्लोप्रिड 17.8% SL (5 ml / 15L टंकी)।\n• फूल आने के समय दोपहर में स्प्रे न करें।';
    } else if (q.includes('रोग') || q.includes('पीला') || q.includes('झुलसा') || q.includes('blight')) {
      reply = '• पत्ती के धब्बे या पीलेपन के लिए होम स्क्रीन से सही फ़सल चुनकर स्कैन करें।\n• पुष्टि व तुरंत सलाह के लिए Kisan Call Centre (1800-180-1551, टोल-फ़्री) पर कॉल करें।';
    } else {
      reply = `आपका सवाल ("${String(message).slice(0, 60)}") मिल गया है!\n• रोग पहचान के लिए 📷 स्कैन बटन दबाएँ।\n• प्रमाणित सलाह के लिए KCC टोल-फ़्री 1800-180-1551 पर कॉल करें।\n(नोट: NVIDIA NIM केवल Dev/Test उपयोग के लिए है।)`;
    }
  }

  if (mongoConnected) {
    ChatMessage.insertMany([
      { sessionId, role: 'user', content: String(message).trim() },
      { sessionId, role: 'assistant', content: reply, model: source },
    ]).catch(() => {});
  }

  res.json({ ok: true, reply, source });
});

// ---------- 3. AI Weather Summary ----------
app.post('/api/weather-summary', async (req, res) => {
  const { location = 'जयपुर', temp, humidity, wind, rainProb, soilMoisture, forecast = [], lang = 'hi' } = req.body || {};

  if (NVIDIA_API_KEY) {
    try {
      const prompt = `Write a short 2-paragraph farming weather summary in ${lang === 'en' ? 'simple English' : 'simple Hindi (Devanagari)'} for ${location}.
Current: ${temp}°C, humidity ${humidity}%, wind ${wind} km/h, rain chance ${rainProb}%, soil moisture ${soilMoisture}%.
Upcoming days: ${JSON.stringify(forecast.slice(0, 5))}.
Include practical advice on spray timing and irrigation. Keep under 60 words.`;
      const summary = await callNvidiaNIM({
        messages: [{ role: 'user', content: prompt }],
        model: NVIDIA_MODEL,
        temperature: 0.3,
        maxTokens: 220,
      });
      if (summary) return res.json({ ok: true, summary: summary.trim(), source: NVIDIA_MODEL });
    } catch (err) {
      console.error('[Weather AI Error]', err.message);
    }
  }

  const sprayOk = Number(wind || 0) < 12 && Number(rainProb || 0) < 35;
  const irrigate = Number(soilMoisture || 20) < 20;
  const summary =
    lang === 'en'
      ? `Today in ${location}, temperature is around ${temp}°C with ${wind} km/h wind and ${rainProb}% rain chance. ${sprayOk ? 'Conditions are suitable for morning spraying (7–10 AM).' : 'Avoid spraying right now due to wind or rain risk.'}\n\n${irrigate ? 'Soil moisture looks low — plan light irrigation.' : 'Soil moisture is balanced for now.'}`
      : `आज ${location} में तापमान लगभग ${temp}°C, हवा ${wind} km/h और बारिश की संभावना ${rainProb}% है। ${sprayOk ? 'सुबह 7 से 10 बजे के बीच छिड़काव के लिए मौसम अनुकूल रहेगा।' : 'तेज़ हवा या बारिश की संभावना के कारण अभी छिड़काव टाल दें।'}\n\n${irrigate ? 'मिट्टी की नमी कम है — हल्की सिंचाई करना लाभदायक रहेगा।' : 'फ़िलहाल मिट्टी की नमी संतुलित है; अगले दिनों में बारिश पर नज़र रखें।'}`;

  res.json({ ok: true, summary, source: 'smart_rule_engine' });
});

// ---------- 4. Reports CRUD ----------
app.get('/api/reports', async (_req, res) => {
  if (mongoConnected) {
    const docs = await ScanReport.find().sort({ createdAt: -1 }).limit(50).lean();
    return res.json({ ok: true, items: docs.map((d) => ({ ...d, id: d._id })), storage: 'mongodb' });
  }
  res.json({ ok: true, items: memReports, storage: 'memory' });
});

app.post('/api/reports', async (req, res) => {
  const payload = req.body || {};
  if (!payload.diseaseName) return res.status(400).json({ ok: false, error: 'diseaseName required' });
  if (mongoConnected) {
    const doc = await ScanReport.create(payload);
    return res.json({ ok: true, item: { ...doc.toObject(), id: doc._id }, storage: 'mongodb' });
  }
  const item = { ...payload, id: 'rep_' + Date.now(), createdAt: new Date().toISOString() };
  memReports.unshift(item);
  res.json({ ok: true, item, storage: 'memory' });
});

app.delete('/api/reports/:id', async (req, res) => {
  const { id } = req.params;
  if (mongoConnected && mongoose.isValidObjectId(id)) {
    await ScanReport.findByIdAndDelete(id);
  } else {
    const idx = memReports.findIndex((r) => String(r.id) === String(id));
    if (idx >= 0) memReports.splice(idx, 1);
  }
  res.json({ ok: true });
});

// ---------- 5. Community CRUD ----------
app.get('/api/community', async (_req, res) => {
  if (mongoConnected) {
    const docs = await CommunityPost.find().sort({ createdAt: -1 }).limit(50).lean();
    return res.json({ ok: true, items: docs.map((d) => ({ ...d, id: d._id })), storage: 'mongodb' });
  }
  res.json({ ok: true, items: memPosts, storage: 'memory' });
});

app.post('/api/community', async (req, res) => {
  const { author, village, crop, title, body, imageUrl } = req.body || {};
  if (!title) return res.status(400).json({ ok: false, error: 'title required' });
  if (mongoConnected) {
    const doc = await CommunityPost.create({ author, village, crop, title, body, imageUrl });
    return res.json({ ok: true, item: { ...doc.toObject(), id: doc._id }, storage: 'mongodb' });
  }
  const item = {
    id: 'c_' + Date.now(),
    author: author || 'रोहित',
    village: village || 'जयपुर, राजस्थान',
    crop: crop || 'गेहूँ',
    title,
    body: body || '',
    likes: 0,
    replies: [],
    imageUrl: imageUrl || '',
    createdAt: new Date().toISOString(),
  };
  memPosts.unshift(item);
  res.json({ ok: true, item, storage: 'memory' });
});

app.post('/api/community/:id/like', async (req, res) => {
  const { id } = req.params;
  if (mongoConnected && mongoose.isValidObjectId(id)) {
    const doc = await CommunityPost.findByIdAndUpdate(id, { $inc: { likes: 1 } }, { new: true });
    return res.json({ ok: true, likes: doc?.likes || 0 });
  }
  const post = memPosts.find((p) => String(p.id) === String(id));
  if (post) post.likes += 1;
  res.json({ ok: true, likes: post?.likes || 0 });
});

app.post('/api/community/:id/reply', async (req, res) => {
  const { id } = req.params;
  const { author = 'किसान साथी', text } = req.body || {};
  if (!text) return res.status(400).json({ ok: false, error: 'text required' });
  if (mongoConnected && mongoose.isValidObjectId(id)) {
    const doc = await CommunityPost.findByIdAndUpdate(
      id,
      { $push: { replies: { author, text } } },
      { new: true }
    );
    return res.json({ ok: true, item: doc });
  }
  const post = memPosts.find((p) => String(p.id) === String(id));
  if (post) {
    post.replies.push({ id: 'r_' + Date.now(), author, text, createdAt: new Date().toISOString() });
  }
  res.json({ ok: true, item: post });
});

// ---------- 6. Fertilizer QR Tokens ----------
app.get('/api/tokens', async (_req, res) => {
  if (mongoConnected) {
    const docs = await FertilizerToken.find().sort({ createdAt: -1 }).lean();
    return res.json({ ok: true, items: docs.map((d) => ({ ...d, id: d._id })) });
  }
  res.json({ ok: true, items: memTokens });
});

app.post('/api/tokens', async (req, res) => {
  const payload = req.body || {};
  const tokenCode = `RAM-${Math.floor(100000 + Math.random() * 899999)}`;
  if (mongoConnected) {
    const doc = await FertilizerToken.create({ ...payload, tokenCode });
    return res.json({ ok: true, item: { ...doc.toObject(), id: doc._id } });
  }
  const item = { ...payload, id: 'tok_' + Date.now(), tokenCode, status: 'सक्रिय', createdAt: new Date().toISOString() };
  memTokens.unshift(item);
  res.json({ ok: true, item });
});

// ---------- 7. Saved GPS Fields ----------
app.get('/api/fields', async (_req, res) => {
  if (mongoConnected) {
    const docs = await SavedField.find().sort({ createdAt: -1 }).lean();
    return res.json({ ok: true, items: docs.map((d) => ({ ...d, id: d._id })) });
  }
  res.json({ ok: true, items: memFields });
});

app.post('/api/fields', async (req, res) => {
  const payload = req.body || {};
  if (mongoConnected) {
    const doc = await SavedField.create(payload);
    return res.json({ ok: true, item: { ...doc.toObject(), id: doc._id } });
  }
  const item = { ...payload, id: 'fld_' + Date.now(), createdAt: new Date().toISOString() };
  memFields.unshift(item);
  res.json({ ok: true, item });
});

// ---------- 8. Free Live Mandi API (data.gov.in Agmarknet + fallback) ----------
app.get('/api/mandi', async (req, res) => {
  const state = req.query.state || 'Rajasthan';
  if (DATA_GOV_API_KEY) {
    try {
      const url = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${encodeURIComponent(DATA_GOV_API_KEY)}&format=json&limit=25&filters[state]=${encodeURIComponent(state)}`;
      const r = await fetch(url);
      if (r.ok) {
        const json = await r.json();
        const records = (json.records || []).map((rec, i) => ({
          id: `gov_${i}`,
          commodity: rec.commodity,
          commodityEn: rec.commodity,
          market: rec.market || rec.district,
          state: rec.state,
          date: rec.arrival_date,
          price: Number(rec.modal_price || rec.max_price || 0),
          min: Number(rec.min_price || 0),
          max: Number(rec.max_price || 0),
          change: 0,
          unit: 'Q',
        }));
        if (records.length) return res.json({ ok: true, items: records, source: 'data.gov.in' });
      }
    } catch (err) {
      console.error('[Mandi API Error]', err.message);
    }
  }
  res.json({ ok: true, items: MANDI_FALLBACK, source: 'cached_rajasthan_mandi' });
});

app.get('/api/marketplace', (_req, res) => res.json({ ok: true, items: MARKETPLACE_PRODUCTS }));
app.get('/api/dealers', (_req, res) => res.json({ ok: true, items: DEALERS_LIST }));
app.get('/api/schemes', (_req, res) => res.json({ ok: true, items: GOVT_SCHEMES }));
app.get('/api/articles', (_req, res) => res.json({ ok: true, items: ARTICLES_NEWS }));

connectMongo().finally(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Ram Agro AI Server] Running at http://localhost:${PORT}`);
  });
});
