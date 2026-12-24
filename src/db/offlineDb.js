import Dexie from 'dexie';

// Non-destructive Dexie.js IndexedDB Offline Database (v2 preserves all v1 stores!)
export const db = new Dexie('RamAgroOfflineDB');

db.version(1).stores({
  reports: '++id, crop, category, diseaseName, severity, createdAt',
  plots: '++id, plotCode, name, crop, areaBigha, areaAcre, createdAt',
  grainLogs: '++id, crop, areaBigha, totalSeeds, seedKg, createdAt',
  tokens: '++id, tokenCode, crop, dealerName, createdAt',
  weatherCache: 'key, updatedAt',
  faq: '++id, crop, topic, keywords',
});

db.version(2).stores({
  reports: '++id, crop, category, diseaseName, severity, createdAt',
  plots: '++id, plotCode, name, crop, areaBigha, areaAcre, createdAt',
  grainLogs: '++id, crop, areaBigha, totalSeeds, seedKg, createdAt',
  tokens: '++id, tokenCode, crop, dealerName, createdAt',
  weatherCache: 'key, updatedAt',
  faq: '++id, crop, topic, keywords',
  farms: '++id, name, crop, sowingDate, createdAt',
  calculations: '++id, type, crop, createdAt',
  notifications: '++id, type, read, createdAt',
  chats: '++id, sessionId, role, createdAt',
  savedItems: 'key, type, createdAt',
});

db.version(3).stores({
  reports: '++id, crop, category, diseaseName, severity, createdAt',
  plots: '++id, plotCode, name, crop, areaBigha, areaAcre, createdAt',
  grainLogs: '++id, crop, areaBigha, totalSeeds, seedKg, createdAt',
  tokens: '++id, tokenCode, crop, dealerName, createdAt',
  weatherCache: 'key, updatedAt',
  faq: '++id, crop, topic, keywords',
  farms: '++id, name, crop, sowingDate, createdAt',
  calculations: '++id, type, crop, createdAt',
  notifications: '++id, type, read, createdAt',
  chats: '++id, sessionId, role, createdAt',
  savedItems: 'key, type, createdAt',
  diary: '++id, farmId, crop, activity, date, createdAt',
});

// Reviewed reference snippets only; legacy FAQ rows may remain in local storage but are never served.
import { REFERENCES } from '../../shared/knowledge.js';
export const CERTIFIED_FAQ_SEED = REFERENCES.map(r=>({crop:'',topic:r.id,keywords:r.terms,answer:r.text,source:r.url}));
let seedingPromise = null;

export async function ensureFaqSeeded() {
  if (seedingPromise) return seedingPromise;
  seedingPromise = (async () => {
    try {
      const count = await db.faq.count();
      if (count === 0) await db.faq.bulkAdd(CERTIFIED_FAQ_SEED);
    } catch {}
  })();
  return seedingPromise;
}

export async function searchOfflineFaq(query) {
  await ensureFaqSeeded();
  const q = (query || '').toLowerCase().trim();
  const rawAll = CERTIFIED_FAQ_SEED;
  const seen = new Set();
  const all = rawAll.filter((x) => {
    const key = `${x.crop}|${x.topic}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (!q) return all.slice(0, 4);
  const tokens = q.split(/[\s,।?]+/).filter(Boolean);
  const scored = all
    .map((item) => {
      const hay = `${item.crop} ${item.topic} ${item.keywords} ${item.answer}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += item.keywords.toLowerCase().includes(tok) ? 3 : 1;
      }
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((x) => x.item);
}
