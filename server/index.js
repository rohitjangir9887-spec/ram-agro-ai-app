import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import {timingSafeEqual} from 'node:crypto';
import {scanPrompt,scanResult,chatMessages,chatResult,validImage,validMode,modelCandidates} from '../shared/ai.js';
import {
  ScanReport,
  CommunityPost,
  FertilizerToken,
  SavedField,
  ChatMessage,
} from './models.js';
import { GOVT_SCHEMES } from './seedData.js';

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
app.use(express.json({ limit: '20mb' }));

// Graceful in-memory fallback when MongoDB URI isn't connected yet
let mongoConnected = false;
const memReports = [];
const memPosts = [];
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

const authorized=(req)=>{const key=process.env.ADMIN_TOKEN||'',token=(req.get('authorization')||'').replace(/^Bearer /,'');return Boolean(key&&token&&Buffer.byteLength(key)===Buffer.byteLength(token)&&timingSafeEqual(Buffer.from(key),Buffer.from(token)))};
app.use(['/api/reports','/api/tokens','/api/fields'],(req,res,next)=>authorized(req)?next():res.status(401).json({ok:false,error:'Authorization required'}));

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
app.post('/api/scan', async (req,res)=>{
 const {imageDataUrl,lang='hi',location=''}=req.body||{},category=validMode(req.body?.category);
 if(!validImage(imageDataUrl))return res.status(400).json({ok:false,error:'Valid image required'});
 if(!NVIDIA_API_KEY)return res.status(503).json({ok:false,error:'Vision not configured'});
 for(const model of modelCandidates(NVIDIA_VISION_MODEL,process.env.NVIDIA_VISION_FALLBACK_MODELS)){try{const raw=await callNvidiaNIM({model,messages:[{role:'user',content:[{type:'text',text:scanPrompt(category,lang)},{type:'image_url',image_url:{url:imageDataUrl}}]}],maxTokens:1000});const data=scanResult(raw,category,model,location);if(data)return res.json(data)}catch{}}return res.status(502).json({ok:false,error:'Vision unavailable'})
});

// ---------- 2. AgriGPT Chatbot (NVIDIA NIM + MongoDB history) ----------
app.post('/api/chat',async(req,res)=>{
 const body=req.body||{};if(!String(body.message||'').trim())return res.status(400).json({ok:false,error:'Message required'});
 if(body.imageDataUrl&&!validImage(body.imageDataUrl))return res.status(400).json({ok:false,error:'Invalid image'});
 if(!NVIDIA_API_KEY)return res.status(503).json({ok:false,error:'AI not configured'});
 for(const model of modelCandidates(body.imageDataUrl?NVIDIA_VISION_MODEL:NVIDIA_MODEL,body.imageDataUrl?process.env.NVIDIA_VISION_FALLBACK_MODELS:process.env.NVIDIA_FALLBACK_MODELS)){try{const raw=await callNvidiaNIM({model,messages:chatMessages(body),maxTokens:1600});if(raw)return res.json(chatResult(raw,model))}catch{}}return res.status(502).json({ok:false,error:'AI unavailable'})
});

app.get('/api/admin/status',async(req,res)=>{
 const key=process.env.ADMIN_TOKEN||'',token=(req.get('authorization')||'').replace(/^Bearer /,'');
 res.set('Cache-Control','no-store');
 if(!key||!token||Buffer.byteLength(key)!==Buffer.byteLength(token)||!timingSafeEqual(Buffer.from(key),Buffer.from(token)))return res.status(401).json({ok:false});
 try{return res.json({ok:true,role:'admin',database:mongoConnected?'connected':'memory',reports:mongoConnected?await ScanReport.countDocuments():memReports.length,fields:mongoConnected?await SavedField.countDocuments():memFields.length,nvidia:NVIDIA_API_KEY?'configured':'unavailable',mandi:DATA_GOV_API_KEY?'configured':'unavailable'})}catch{return res.status(503).json({ok:false})}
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
          change: null,
          unit: 'Q',
        }));
        if (records.length) return res.json({ ok: true, items: records.filter(r=>r.price>0), source: 'data.gov.in' });
      }
    } catch (err) {
      console.error('[Mandi API Error]', err.message);
    }
  }
  res.json({ ok: true, items: [], source: 'unavailable' });
});

app.get('/api/marketplace', (_req, res) => res.json({ ok: true, items: [] }));
app.get('/api/dealers', (_req, res) => res.json({ ok: true, items: [] }));
app.get('/api/schemes', (_req, res) => res.json({ ok: true, items: GOVT_SCHEMES }));
app.get('/api/articles', (_req, res) => res.json({ ok: true, items: [] }));

connectMongo().finally(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Ram Agro AI Server] Running at http://localhost:${PORT}`);
  });
});
