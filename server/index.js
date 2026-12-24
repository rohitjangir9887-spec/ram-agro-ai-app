import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import crypto from 'crypto';
import {
  ScanReport,
  FertilizerToken,
  SavedField,
  ChatMessage,
} from './models.js';
import {
  MARKETPLACE_PRODUCTS,
  DEALERS_LIST,
  GOVT_SCHEMES,
  ARTICLES_NEWS,
} from './seedData.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 8787);
const MONGODB_URI = (process.env.MONGODB_URI || '').trim();
const NVIDIA_API_KEY = (process.env.NVIDIA_API_KEY || '').trim();
const NVIDIA_BASE_URL = (process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1').replace(/\/$/, '');
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || 'meta/llama-3.3-70b-instruct';
const NVIDIA_FALLBACK_MODELS = (process.env.NVIDIA_FALLBACK_MODELS || 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning,meta/llama-3.1-8b-instruct')
  .split(',').map((s) => s.trim()).filter(Boolean);
const NVIDIA_VISION_MODEL = process.env.NVIDIA_VISION_MODEL || 'meta/llama-3.2-90b-vision-instruct';
const NVIDIA_VISION_FALLBACKS = (process.env.NVIDIA_VISION_FALLBACK_MODELS || 'nvidia/nemotron-nano-12b-v2-vl')
  .split(',').map((s) => s.trim()).filter(Boolean);
const DATA_GOV_API_KEY = (process.env.DATA_GOV_API_KEY || '').trim();

const ADMIN_USERNAME = (process.env.ADMIN_USERNAME || 'admin').trim();
const ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || '').trim();
const ADMIN_TOKEN_SECRET = (process.env.ADMIN_TOKEN_SECRET || crypto.randomBytes(32).toString('hex')).trim();

app.use(cors());
app.use(express.json({ limit: '14mb' }));

// Runtime real metrics & error log ring buffer (no fake numbers)
let mongoConnected = false;
const memReports = [];
const memTokens = [];
const memFields = [];
const memFeedback = [];
const managedSchemes = [...GOVT_SCHEMES];
const managedProducts = [...MARKETPLACE_PRODUCTS];
const managedNatural = [];

const runtimeStats = {
  startedAt: new Date().toISOString(),
  totalScans: 0,
  totalChats: 0,
  aiSuccessCount: 0,
  aiFallbackCount: 0,
  uniqueClients: new Set(),
  errors: [],
};

function logServerError(scope, message) {
  runtimeStats.errors.unshift({
    id: 'err_' + Date.now(),
    scope,
    message: String(message).slice(0, 240),
    at: new Date().toISOString(),
  });
  if (runtimeStats.errors.length > 50) runtimeStats.errors.length = 50;
}

app.use((req, _res, next) => {
  const clientKey = req.headers['x-client-id'] || req.ip || 'unknown';
  runtimeStats.uniqueClients.add(String(clientKey));
  next();
});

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
    logServerError('mongodb', err.message);
    console.error('[MongoDB] Connection failed, using fallback:', err.message);
  }
}

// HMAC-SHA256 Admin Token Auth
function signAdminToken(username) {
  const payload = Buffer.from(JSON.stringify({ sub: username, role: 'admin', exp: Date.now() + 12 * 3600 * 1000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', ADMIN_TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token) {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', ADMIN_TOKEN_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (parsed.exp < Date.now() || parsed.role !== 'admin') return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireAdmin(req, res, next) {
  if (!ADMIN_PASSWORD) {
    return res.status(503).json({ ok: false, error: 'ADMIN_PASSWORD not configured on server' });
  }
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const decoded = verifyAdminToken(token);
  if (!decoded) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  req.admin = decoded;
  next();
}

async function callNvidiaWithFallback({ messages, models, temperature = 0.35, maxTokens = 900 }) {
  if (!NVIDIA_API_KEY) return null;
  let lastErr = null;
  for (const model of models) {
    try {
      const res = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${NVIDIA_API_KEY}`,
        },
        body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}: ${errText.slice(0, 140)}`);
      }
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (content) return { content, model };
    } catch (err) {
      lastErr = err;
      logServerError(`nim:${model}`, err.message);
    }
  }
  if (lastErr) throw lastErr;
  return null;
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

// Lightweight Government / ICAR Knowledge Base RAG
const RAG_DOCS = [
  {
    id: 'icar-yellow-rust',
    title: 'ICAR Wheat Yellow Rust Advisory',
    keywords: ['wheat', 'yellow rust', 'पीला रतुआ', 'गेहूँ', 'propiconazole'],
    snippet: 'Yellow rust (Puccinia striiformis): yellow powder stripes on leaves. Spray Propiconazole 25% EC @ 1 ml/L (15 ml / 15L pump) in early morning. Avoid excess urea.',
  },
  {
    id: 'nfsm-jeevamrit',
    title: 'NFSM Natural Farming — Jeevamrit & Beejamrit',
    keywords: ['jeevamrit', 'beejamrit', 'जीवामृत', 'बीजामृत', 'natural farming', 'प्राकृतिक'],
    snippet: 'Jeevamrit: 10 kg desi cow dung + 10 L urine + 2 kg jaggery + 2 kg pulse flour + 1 handful bund soil in 200 L water; ferment 5-7 days. Apply 200 L/acre with irrigation.',
  },
  {
    id: 'pm-kisan',
    title: 'PM-KISAN & PMFBY Official Guidelines',
    keywords: ['pm-kisan', 'pmfby', 'kcc', 'योजना', 'बीमा', 'scheme', 'soil health'],
    snippet: 'PM-KISAN (pmkisan.gov.in): ₹6,000/year in 3 installments. PMFBY (pmfby.gov.in): crop insurance against natural calamities. Soil Health Card (soilhealth.dac.gov.in): free soil testing.',
  },
  {
    id: 'icar-aphids',
    title: 'ICAR Mustard Aphid (Lipaphis erysimi) IPM',
    keywords: ['mustard', 'सरसों', 'aphid', 'माहू', 'neem'],
    snippet: 'Mustard aphid: install yellow sticky traps. Spray Neem oil 10000 PPM (45 ml / 15L) or NSKE 5% after 5 PM to protect honeybees.',
  },
];

function retrieveRagContext(query) {
  const q = String(query || '').toLowerCase();
  const hits = RAG_DOCS.filter((d) => d.keywords.some((k) => q.includes(k.toLowerCase())));
  const schemeHits = managedSchemes.filter((s) =>
    `${s.name} ${s.desc}`.toLowerCase().split(/\s+/).some((w) => w.length > 3 && q.includes(w))
  );
  return {
    citations: [
      ...hits.map((h) => ({ title: h.title, snippet: h.snippet })),
      ...schemeHits.slice(0, 2).map((s) => ({ title: s.name, snippet: `${s.benefit} — ${s.url}` })),
    ],
  };
}

// ---------- Health ----------
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: 'Ram Agro AI',
    mongo: mongoConnected ? 'connected' : MONGODB_URI ? 'error' : 'not_configured',
    nvidia: NVIDIA_API_KEY ? 'configured' : 'not_configured',
    nvidiaModel: NVIDIA_MODEL,
    nvidiaVisionModel: NVIDIA_VISION_MODEL,
    mandiApi: DATA_GOV_API_KEY ? 'configured' : 'not_configured',
    adminConfigured: !!ADMIN_PASSWORD,
  });
});

// ---------- 1. Advanced HD Scan (Auto & Manual via NVIDIA NIM Vision) ----------
app.post('/api/scan', async (req, res) => {
  runtimeStats.totalScans += 1;
  const { imageDataUrl, mode = 'auto', manualType = 'disease', crop = '', lang = 'hi', location = '' } = req.body || {};

  if (!NVIDIA_API_KEY || !imageDataUrl) {
    runtimeStats.aiFallbackCount += 1;
    return res.json({
      ok: false,
      error: !NVIDIA_API_KEY ? 'NVIDIA_API_KEY_NOT_CONFIGURED' : 'IMAGE_REQUIRED',
      poweredBy: 'unavailable',
    });
  }

  try {
    const prompt = `You are an expert Indian agronomist for Ram Agro AI.
Scan Mode: ${mode} (${mode === 'manual' ? `farmer selected ${manualType}${crop ? ` for crop "${crop}"` : ''}` : 'auto identify plant & assess visible symptoms'}).
Reply ONLY in valid JSON (no markdown fences) with exact keys:
{
  "commonName": "Crop common name",
  "scientificName": "Latin binomial name",
  "category": "${manualType}",
  "diseaseName": "Detected disease/pest/deficiency or Healthy",
  "symptoms": ["Observed symptom 1", "Observed symptom 2"],
  "severity": "low" | "moderate" | "high" | "healthy",
  "confidence": number between 0 and 100 based strictly on visual clarity,
  "nextSteps": ["Step 1", "Step 2"],
  "natural": { "name": "ICAR/NFSM natural option", "amount": "dose", "perUnit": "15L pump", "timing": "timing" },
  "conventional": { "name": "Registered chemical reference", "amount": "dose", "perUnit": "15L pump", "timing": "timing" },
  "citations": ["ICAR / State Agri Univ / Product Label"]
}
If image is blurry or unrecognizable, set confidence < 30 and advise retaking a clear photo.
Language: ${lang === 'en' ? 'English' : 'Simple Hindi (Devanagari)'}.`;

    const result = await callNvidiaWithFallback({
      models: [NVIDIA_VISION_MODEL, ...NVIDIA_VISION_FALLBACKS],
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageDataUrl } },
          ],
        },
      ],
      temperature: 0.2,
      maxTokens: 800,
    });

    const parsed = safeJsonParse(result?.content || '');
    if (!parsed || !parsed.commonName) {
      runtimeStats.aiFallbackCount += 1;
      return res.json({ ok: false, error: 'PARSE_FAILED', poweredBy: 'unavailable' });
    }
    runtimeStats.aiSuccessCount += 1;
    const report = { ...parsed, crop: parsed.commonName, location, source: result.model, createdAt: new Date().toISOString() };
    return res.json({ ok: true, report, poweredBy: result.model });
  } catch (err) {
    runtimeStats.aiFallbackCount += 1;
    logServerError('scan', err.message);
    return res.status(502).json({ ok: false, error: err.message, poweredBy: 'unavailable' });
  }
});

// ---------- 2. Ram Agro AI Assistant (NVIDIA NIM + Fallback + RAG + Answer Styles) ----------
app.post('/api/chat', async (req, res) => {
  runtimeStats.totalChats += 1;
  const { message, imageDataUrl = '', answerStyle = 'auto', lang = 'hi', location = 'India', sessionId = 'default' } = req.body || {};
  if (!message || !String(message).trim()) {
    return res.status(400).json({ ok: false, error: 'Message required' });
  }

  const rag = retrieveRagContext(message);
  const styleInstructions = {
    auto: 'Choose the clearest format (bullets, table, or short steps).',
    text: 'Respond in clear structured paragraphs and bullet points.',
    handwriting: 'Respond as concise field-notebook style notes with numbered steps.',
    sketch: 'Include an ASCII/clean step-by-step visual field sketch or layout alongside short notes.',
    diagram: 'Include a valid ```mermaid flowchart TD``` diagram illustrating the farming workflow or disease cycle, plus brief explanation.',
    table: 'Present the core comparison, schedule, or dosage in a clean Markdown table.',
  };

  if (!NVIDIA_API_KEY) {
    runtimeStats.aiFallbackCount += 1;
    return res.json({
      ok: false,
      error: 'NVIDIA_API_KEY_NOT_CONFIGURED',
      citations: rag.citations,
      source: 'offline_rag_only',
    });
  }

  try {
    const ragBlock = rag.citations.length
      ? `\nVerified Reference Context:\n${rag.citations.map((c) => `- [${c.title}]: ${c.snippet}`).join('\n')}`
      : '';

    const systemPrompt = `${lang === 'en' ? 'You are Ram Agro AI, an agricultural advisor for Indian farmers' : 'आप Ram Agro AI हैं, भारतीय किसानों के लिए प्रमाणित कृषि सलाहकार'} (Region: ${location}).
Style requirement: ${styleInstructions[answerStyle] || styleInstructions.auto}
Never fabricate dosages or government scheme payouts; cite sources honestly.${ragBlock}`;

    const userContent = imageDataUrl
      ? [
          { type: 'text', text: String(message).trim() },
          { type: 'image_url', image_url: { url: imageDataUrl } },
        ]
      : String(message).trim();

    const models = imageDataUrl ? [NVIDIA_VISION_MODEL, ...NVIDIA_VISION_FALLBACKS] : [NVIDIA_MODEL, ...NVIDIA_FALLBACK_MODELS];
    const result = await callNvidiaWithFallback({
      models,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      temperature: 0.35,
      maxTokens: 900,
    });

    runtimeStats.aiSuccessCount += 1;
    if (mongoConnected) {
      ChatMessage.insertMany([
        { sessionId, role: 'user', content: String(message).trim() },
        { sessionId, role: 'assistant', content: result.content, model: result.model },
      ]).catch(() => {});
    }

    return res.json({ ok: true, reply: result.content, source: result.model, citations: rag.citations });
  } catch (err) {
    runtimeStats.aiFallbackCount += 1;
    logServerError('chat', err.message);
    return res.status(502).json({ ok: false, error: err.message, citations: rag.citations });
  }
});

// ---------- 3. Reports, Tokens, Fields ----------
app.get('/api/reports', async (_req, res) => {
  try {
    if (mongoConnected) {
      const docs = await ScanReport.find().sort({ createdAt: -1 }).limit(50).lean();
      return res.json({ ok: true, items: docs.map((d) => ({ ...d, id: d._id })), storage: 'mongodb' });
    }
  } catch (err) {
    logServerError('reports:get', err.message);
  }
  res.json({ ok: true, items: memReports, storage: 'memory' });
});

app.post('/api/reports', async (req, res) => {
  const payload = req.body || {};
  if (!payload.diseaseName) return res.status(400).json({ ok: false, error: 'diseaseName required' });
  try {
    if (mongoConnected) {
      const doc = await ScanReport.create(payload);
      return res.json({ ok: true, item: { ...doc.toObject(), id: doc._id } });
    }
  } catch (err) {
    logServerError('reports:post', err.message);
  }
  const item = { ...payload, id: 'rep_' + Date.now(), createdAt: new Date().toISOString() };
  memReports.unshift(item);
  res.json({ ok: true, item });
});

app.delete('/api/reports/:id', async (req, res) => {
  const { id } = req.params;
  try {
    if (mongoConnected && mongoose.isValidObjectId(id)) {
      await ScanReport.findByIdAndDelete(id);
      return res.json({ ok: true });
    }
  } catch (err) {
    logServerError('reports:delete', err.message);
  }
  const idx = memReports.findIndex((r) => String(r.id) === String(id));
  if (idx >= 0) memReports.splice(idx, 1);
  res.json({ ok: true });
});

app.get('/api/tokens', async (_req, res) => {
  try {
    if (mongoConnected) {
      const docs = await FertilizerToken.find().sort({ createdAt: -1 }).lean();
      return res.json({ ok: true, items: docs.map((d) => ({ ...d, id: d._id })) });
    }
  } catch (err) {
    logServerError('tokens:get', err.message);
  }
  res.json({ ok: true, items: memTokens });
});

app.post('/api/tokens', async (req, res) => {
  const payload = req.body || {};
  const tokenCode = `RAM-${Math.floor(100000 + Math.random() * 899999)}`;
  const item = { ...payload, id: 'tok_' + Date.now(), tokenCode, status: 'स्थानीय संदर्भ', createdAt: new Date().toISOString() };
  memTokens.unshift(item);
  res.json({ ok: true, item });
});

app.get('/api/fields', async (_req, res) => res.json({ ok: true, items: memFields }));
app.post('/api/fields', async (req, res) => {
  const item = { ...(req.body || {}), id: 'fld_' + Date.now(), createdAt: new Date().toISOString() };
  memFields.unshift(item);
  res.json({ ok: true, item });
});

// ---------- 4. Real Mandi API Only (No fake fallback data!) ----------
app.get('/api/mandi', async (req, res) => {
  const state = req.query.state || 'Rajasthan';
  if (!DATA_GOV_API_KEY) {
    return res.json({ ok: true, items: [], source: 'unavailable', message: 'DATA_GOV_API_KEY not configured' });
  }
  try {
    const url = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${encodeURIComponent(DATA_GOV_API_KEY)}&format=json&limit=30&filters[state]=${encodeURIComponent(state)}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`AGMARKNET HTTP ${r.status}`);
    const json = await r.json();
    const records = (json.records || []).map((rec, i) => ({
      id: `gov_${i}`,
      commodity: rec.commodity,
      market: rec.market || rec.district,
      district: rec.district,
      state: rec.state,
      date: rec.arrival_date,
      price: Number(rec.modal_price || rec.max_price || 0),
      min: Number(rec.min_price || 0),
      max: Number(rec.max_price || 0),
      unit: 'Q',
    }));
    return res.json({ ok: true, items: records, source: 'data.gov.in', updatedAt: new Date().toISOString() });
  } catch (err) {
    logServerError('mandi', err.message);
    return res.json({ ok: false, items: [], source: 'unavailable', error: err.message });
  }
});

app.get('/api/marketplace', (_req, res) => res.json({ ok: true, items: managedProducts }));
app.get('/api/dealers', (_req, res) => res.json({ ok: true, items: DEALERS_LIST }));
app.get('/api/schemes', (_req, res) => res.json({ ok: true, items: managedSchemes }));
app.get('/api/articles', (_req, res) => res.json({ ok: true, items: ARTICLES_NEWS }));

app.post('/api/feedback', (req, res) => {
  const { name = 'Farmer', message } = req.body || {};
  if (!message || !String(message).trim()) return res.status(400).json({ ok: false, error: 'Feedback required' });
  const item = { id: 'fb_' + Date.now(), name, message: String(message).trim(), createdAt: new Date().toISOString() };
  memFeedback.unshift(item);
  res.json({ ok: true, item });
});

// ---------- 5. Secure Server-Side Admin Auth & Management ----------
app.post('/api/admin/login', (req, res) => {
  if (!ADMIN_PASSWORD) {
    return res.status(503).json({ ok: false, error: 'Admin login disabled: ADMIN_PASSWORD env var not set' });
  }
  const { username, password } = req.body || {};
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    return res.json({ ok: true, token: signAdminToken(username), username });
  }
  return res.status(401).json({ ok: false, error: 'Invalid admin credentials' });
});

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  res.json({
    ok: true,
    stats: {
      uniqueUsers: runtimeStats.uniqueClients.size,
      totalScans: runtimeStats.totalScans,
      totalChats: runtimeStats.totalChats,
      aiSuccessCount: runtimeStats.aiSuccessCount,
      aiFallbackCount: runtimeStats.aiFallbackCount,
      reportsStored: memReports.length,
      schemesCount: managedSchemes.length,
      productsCount: managedProducts.length,
      naturalCustomCount: managedNatural.length,
      feedbackCount: memFeedback.length,
    },
    apiStatus: {
      mongo: mongoConnected ? 'connected' : 'memory_only',
      nvidiaNim: NVIDIA_API_KEY ? 'configured' : 'not_configured',
      agmarknet: DATA_GOV_API_KEY ? 'configured' : 'not_configured',
    },
    errors: runtimeStats.errors,
    feedback: memFeedback,
  });
});

app.post('/api/admin/schemes', requireAdmin, (req, res) => {
  const s = req.body || {};
  if (!s.name || !s.url) return res.status(400).json({ ok: false, error: 'name and url required' });
  const item = { ...s, id: s.id || 'sch_' + Date.now() };
  managedSchemes.unshift(item);
  res.json({ ok: true, item, items: managedSchemes });
});

app.delete('/api/admin/schemes/:id', requireAdmin, (req, res) => {
  const idx = managedSchemes.findIndex((x) => x.id === req.params.id);
  if (idx >= 0) managedSchemes.splice(idx, 1);
  res.json({ ok: true, items: managedSchemes });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const p = req.body || {};
  if (!p.name || !p.price) return res.status(400).json({ ok: false, error: 'name and price required' });
  const item = { ...p, id: p.id || 'prd_' + Date.now() };
  managedProducts.unshift(item);
  res.json({ ok: true, item, items: managedProducts });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const idx = managedProducts.findIndex((x) => x.id === req.params.id);
  if (idx >= 0) managedProducts.splice(idx, 1);
  res.json({ ok: true, items: managedProducts });
});

app.get('/api/admin/natural-products', requireAdmin, (_req, res) => res.json({ ok: true, items: managedNatural }));
app.post('/api/admin/natural-products', requireAdmin, (req, res) => {
  const n = req.body || {};
  if (!n.name) return res.status(400).json({ ok: false, error: 'name required' });
  const item = { ...n, id: n.id || 'nat_' + Date.now() };
  managedNatural.unshift(item);
  res.json({ ok: true, item, items: managedNatural });
});

app.delete('/api/admin/natural-products/:id', requireAdmin, (req, res) => {
  const idx = managedNatural.findIndex((x) => x.id === req.params.id);
  if (idx >= 0) managedNatural.splice(idx, 1);
  res.json({ ok: true, items: managedNatural });
});

connectMongo().finally(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Ram Agro AI Server] Running at http://localhost:${PORT}`);
  });
});
