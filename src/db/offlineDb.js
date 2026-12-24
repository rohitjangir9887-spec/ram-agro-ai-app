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

// Certified KCC / ICAR-aligned Offline FAQ Knowledge Base (₹0, works without internet)
export const CERTIFIED_FAQ_SEED = [
  {
    crop: 'गेहूँ',
    topic: 'पीला रतुआ (Yellow Rust)',
    keywords: 'गेहूँ wheat पीला रतुआ yellow rust धारी फफूँद पत्ती पीली rust',
    answer:
      '• पहचान: पत्तियों पर हल्के पीले रंग की समानांतर धारियाँ/पाउडर (उँगली पर पीला पाउडर लगता है — किसी अन्य पौधे से न उलझें)।\n• उपाय: लक्षण दिखते ही प्रोपिकोनाज़ोल 25% EC (15 ml / 15L पानी टंकी) या टेबुकोनाज़ोल का छिड़काव सुबह 7–10 बजे करें।\n• सावधानी: अधिक यूरिया न डालें और 12 दिन बाद खेत पुनः जाँचें। (स्रोत: ICAR / कृषि विभाग सलाह)',
    source: 'ICAR / KCC ऑफ़लाइन ज्ञानकोश',
  },
  {
    crop: 'गेहूँ',
    topic: 'पहली सिंचाई व यूरिया (CRI अवस्था)',
    keywords: 'गेहूँ wheat यूरिया urea सिंचाई खाद cri दाना irrigation',
    answer:
      '• पहली सिंचाई (CRI अवस्था) बुवाई के 20–25 दिन बाद अवश्य करें।\n• यूरिया की मात्रा: मिट्टी जाँच (Soil Health Card) के अनुसार प्रति एकड़ ~45 kg की पहली किस्त दें; पत्तियों पर त्वरित असर हेतु नैनो यूरिया (50 ml / 15L टंकी) सुबह उपयोग करें।\n• सटीक बोरी हिसाब के लिए ऐप का "खाद गणना" खोलें।',
    source: 'ICAR / KCC ऑफ़लाइन ज्ञानकोश',
  },
  {
    crop: 'गेहूँ',
    topic: 'मंडूसी (गुल्ली डंडा) खरपतवार',
    keywords: 'गेहूँ wheat खरपतवार weed मंडूसी गुल्ली डंडा घास',
    answer:
      '• पहचान: संकरी पत्ती वाली जंगली घास जो शुरुआती अवस्था में गेहूँ जैसी दिखती है (पुष्टि: जड़ के पास हल्का गुलाबी रंग)।\n• उपाय: पहली सिंचाई के बाद (30–35 दिन) क्लॉडिनाफॉप 15% WP (16 ग्राम / 15L टंकी) फ्लैट फैन नोज़ल से छिड़कें।\n• दीर्घकालिक उपाय: अगले वर्ष फसल चक्र बदलकर सरसों या चना बोएँ।',
    source: 'ICAR / KCC ऑफ़लाइन ज्ञानकोश',
  },
  {
    crop: 'सरसों',
    topic: 'माहू कीट (Aphids)',
    keywords: 'सरसों mustard माहू aphid कीट चेपा काला चिपचिपा',
    answer:
      '• पहचान: कोमल तनों व फूलों पर छोटे हरे/काले रस चूसक कीटों का गुच्छा।\n• जैविक उपाय: नीम तेल 10000 PPM (45 ml / 15L टंकी) शाम 5 बजे के बाद छिड़कें ताकि मधुमक्खियों को नुकसान न हो।\n• रासायनिक उपाय: गंभीर प्रकोप पर इमिडाक्लोप्रिड 17.8% SL (5 ml / 15L टंकी) शाम को दें।',
    source: 'ICAR / KCC ऑफ़लाइन ज्ञानकोश',
  },
  {
    crop: 'टमाटर',
    topic: 'अगेती झुलसा (Early Blight)',
    keywords: 'टमाटर tomato आलू झुलसा blight धब्बा काला भूरा',
    answer:
      '• पहचान: निचली पत्तियों पर गहरे भूरे गोल छल्ले (टारगेट जैसे धब्बे)।\n• उपाय: प्रभावित निचली पत्तियाँ हटाएँ और मैनकोज़ेब 75% WP (40 ग्राम / 15L टंकी) सुबह 6–9 बजे स्प्रे करें।\n• जैविक उपाय: ट्राइकोडर्मा व नीम अर्क का 7–10 दिन अंतराल पर छिड़काव।',
    source: 'ICAR / KCC ऑफ़लाइन ज्ञानकोश',
  },
  {
    crop: 'प्याज़',
    topic: 'बैंगनी धब्बा (Purple Blotch)',
    keywords: 'प्याज़ onion लहसुन बैंगनी धब्बा purple blotch फफूँद',
    answer:
      '• पहचान: पत्तियों पर सफेद किनारों वाले बैंगनी/भूरे लंबे धब्बे।\n• उपाय: मैनकोज़ेब 75% WP (40 ग्राम) + चिपकाने वाला स्टीकर प्रति 15L टंकी में मिलाकर सुबह स्प्रे करें।\n• जल निकासी अच्छी रखें और शाम को ऊपर से पानी न डालें।',
    source: 'ICAR / KCC ऑफ़लाइन ज्ञानकोश',
  },
  {
    crop: 'सभी फसलें',
    topic: 'स्प्रे (छिड़काव) का सही मौसम व सुरक्षा',
    keywords: 'स्प्रे spray मौसम हवा बारिश समय कब करें सुरक्षा weather',
    answer:
      '• सर्वोत्तम समय: सुबह 6–10 बजे या शाम 4–6 बजे जब हवा की गति 10 km/h से कम हो और बारिश की संभावना <30% हो।\n• तेज़ धूप या दोपहर में स्प्रे करने से दवा उड़ जाती है और पत्तियाँ झुलस सकती हैं।\n• स्प्रे के दौरान मास्क/दस्ताने पहनें और उत्पाद लेबल की अनुशंसित मात्रा मानें।',
    source: 'KCC / राज्य कृषि विभाग',
  },
  {
    crop: 'मिट्टी व पानी',
    topic: 'मुफ़्त मिट्टी जाँच व सरकारी योजनाएं',
    keywords: 'मिट्टी soil health card योजना pmkisan pmfby kcc सब्सिडी मुफ़्त scheme',
    answer:
      '• मुफ़्त मिट्टी जाँच: soilhealth.dac.gov.in या नज़दीकी कृषि विज्ञान केंद्र (KVK) पर सैंपल दें।\n• प्रमुख योजनाएं: PM-KISAN (₹6,000/वर्ष), PMFBY (फसल बीमा), KCC (सस्ता ऋण), और राजस्थान के लिए राज किसान साथी पोर्टल।\n• ऐप में "सरकारी योजनाएँ" खोलकर आधिकारिक पोर्टल पर जाएँ।',
    source: 'भारत सरकार / राज किसान साथी',
  },
];

let seedingPromise = null;

export async function ensureFaqSeeded() {
  if (seedingPromise) return seedingPromise;
  seedingPromise = (async () => {
    try {
      const count = await db.faq.count();
      if (count === 0) await db.faq.bulkAdd(CERTIFIED_FAQ_SEED);
      const nCount = await db.notifications.count();
      if (nCount === 0) {
        await db.notifications.bulkAdd([
          {
            type: 'weather',
            title: 'मौसम जाँच उपलब्ध',
            body: 'अपनी लोकेशन के लिए ताज़ा MET Norway मौसम और स्प्रे समय जाँचें।',
            read: 0,
            createdAt: new Date().toISOString(),
          },
          {
            type: 'tip',
            title: 'फ़सल जाँच सुरक्षा',
            body: 'गलत पहचान से बचने के लिए स्कैन करने से पहले हमेशा सही फ़सल चुनें।',
            read: 0,
            createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
          },
        ]);
      }
    } catch {}
  })();
  return seedingPromise;
}

export async function searchOfflineFaq(query) {
  await ensureFaqSeeded();
  const q = (query || '').toLowerCase().trim();
  const rawAll = await db.faq.toArray().catch(() => CERTIFIED_FAQ_SEED);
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
