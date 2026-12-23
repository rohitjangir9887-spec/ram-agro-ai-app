import React, { useState } from 'react';
import { IconBack } from '../components/Icons';
import { db } from '../db/offlineDb';
import { fetchNasaPowerHistory, fetchSoilGridsEstimate, estimateWaterBudget } from '../services/zeroCostApis';

// Seed / Grain Calculator ("दाना हिसाब") + SoilGrids + NASA POWER + Water Budget
const SEED_SPECS = {
  गेहूँ: { seedRatePerAcreKg: 40, seedsPerGram: 25, germPct: 90, spacingNote: 'पंक्ति 20–22 cm' },
  सरसों: { seedRatePerAcreKg: 1.5, seedsPerGram: 220, germPct: 88, spacingNote: 'पंक्ति 30 cm' },
  बाजरा: { seedRatePerAcreKg: 2.0, seedsPerGram: 120, germPct: 85, spacingNote: 'पंक्ति 45 cm' },
  चना: { seedRatePerAcreKg: 30, seedsPerGram: 4.5, germPct: 88, spacingNote: 'पंक्ति 30 cm' },
  टमाटर: { seedRatePerAcreKg: 0.12, seedsPerGram: 320, germPct: 85, spacingNote: '60×45 cm' },
  धान: { seedRatePerAcreKg: 10, seedsPerGram: 40, germPct: 90, spacingNote: 'नर्सरी 20×15 cm' },
};

export default function GrainCalcScreen({ lang, coords, weather, onBack, onShowToast }) {
  const [tab, setTab] = useState('grain');
  const [crop, setCrop] = useState('गेहूँ');
  const [bigha, setBigha] = useState(2);
  const [sampleGrams, setSampleGrams] = useState(10);
  const [sampleCount, setSampleCount] = useState(250);
  const [grainResult, setGrainResult] = useState(null);

  const [soil, setSoil] = useState(null);
  const [nasa, setNasa] = useState(null);
  const [loadingEnv, setLoadingEnv] = useState(false);

  const water = estimateWaterBudget({
    crop,
    areaBigha: bigha,
    temp: weather?.temp || 24,
    rainMm: weather?.rainMm || 0,
    soilMoisture: weather?.soilMoisture,
  });

  const calcGrain = async () => {
    const spec = SEED_SPECS[crop] || SEED_SPECS.गेहूँ;
    const acre = Number(bigha || 1) * 0.625;
    const seedKg = Number((spec.seedRatePerAcreKg * acre).toFixed(2));
    const measuredPerGram = sampleGrams > 0 && sampleCount > 0 ? sampleCount / sampleGrams : spec.seedsPerGram;
    const totalSeeds = Math.round(seedKg * 1000 * measuredPerGram);
    const expectedPlants = Math.round(totalSeeds * (spec.germPct / 100));
    const res = {
      crop,
      bigha,
      seedKg,
      measuredPerGram: measuredPerGram.toFixed(1),
      totalSeeds,
      expectedPlants,
      spacingNote: spec.spacingNote,
      germPct: spec.germPct,
    };
    setGrainResult(res);
    await db.grainLogs.add({ ...res, areaBigha: bigha, createdAt: new Date().toISOString() }).catch(() => {});
    onShowToast(lang === 'hi' ? 'दाना हिसाब ऑफ़लाइन सेव हो गया ✓' : 'Seed count saved offline');
  };

  const loadSoilAndClimate = async () => {
    setLoadingEnv(true);
    const [s, n] = await Promise.all([
      fetchSoilGridsEstimate(coords.lat, coords.lng),
      fetchNasaPowerHistory(coords.lat, coords.lng),
    ]);
    setSoil(s);
    setNasa(n);
    setLoadingEnv(false);
  };

  return (
    <div className="stack screen-in">
      <div className="page-top">
        <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
        <h2 className="page-title">{lang === 'hi' ? 'दाना हिसाब व मिट्टी-जल' : 'Grain Count & Soil'}</h2>
        <div style={{ width: 36 }} />
      </div>

      <div className="seg-light">
        <button className={tab === 'grain' ? 'active' : ''} onClick={() => setTab('grain')}>
          🌾 {lang === 'hi' ? 'दाना हिसाब' : 'Seed Count'}
        </button>
        <button className={tab === 'soil' ? 'active' : ''} onClick={() => { setTab('soil'); if (!soil && !nasa) loadSoilAndClimate(); }}>
          🌍 {lang === 'hi' ? 'मिट्टी व जल बजट' : 'Soil & Water'}
        </button>
      </div>

      {tab === 'grain' ? (
        <div className="stack-sm">
          <div className="card stack-sm">
            <label style={{ fontSize: 12.5, fontWeight: 800 }}>{lang === 'hi' ? 'फ़सल चुनें' : 'Crop'}</label>
            <select className="select-field" value={crop} onChange={(e) => { setCrop(e.target.value); setSampleCount(Math.round((SEED_SPECS[e.target.value]?.seedsPerGram || 25) * sampleGrams)); }}>
              {Object.keys(SEED_SPECS).map((k) => <option key={k} value={k}>{k}</option>)}
            </select>

            <label style={{ fontSize: 12.5, fontWeight: 800 }}>{lang === 'hi' ? 'खेत का आकार (पक्का बीघा)' : 'Field Area (Bigha)'}</label>
            <input className="input-field" type="number" step="0.5" min="0.5" value={bigha} onChange={(e) => setBigha(Number(e.target.value))} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 800 }}>{lang === 'hi' ? 'सैंपल वजन (ग्राम)' : 'Sample (g)'}</label>
                <input className="input-field" type="number" min="1" value={sampleGrams} onChange={(e) => setSampleGrams(Number(e.target.value))} />
              </div>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 800 }}>{lang === 'hi' ? 'गिने गए दाने' : 'Grains Counted'}</label>
                <input className="input-field" type="number" min="1" value={sampleCount} onChange={(e) => setSampleCount(Number(e.target.value))} />
              </div>
            </div>

            <button onClick={calcGrain} className="spring-btn btn-primary">
              🧮 {lang === 'hi' ? 'दाना व बीज मात्रा निकालें' : 'Calculate Seeds'}
            </button>
          </div>

          {grainResult && (
            <div className="card stack-sm screen-in">
              <h3 className="section-title">{grainResult.crop} — {grainResult.bigha} {lang === 'hi' ? 'बीघा हिसाब' : 'Bigha'}</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, textAlign: 'center' }}>
                <div style={{ background: '#ECFDF3', borderRadius: 16, padding: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#475569' }}>{lang === 'hi' ? 'कुल बीज' : 'Total Seed'}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#15803D' }}>{grainResult.seedKg} kg</div>
                </div>
                <div style={{ background: '#EFF6FF', borderRadius: 16, padding: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#475569' }}>{lang === 'hi' ? 'अनुमानित दाने/ग्राम' : 'Grains/g'}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#1D4ED8' }}>{grainResult.measuredPerGram}</div>
                </div>
              </div>
              <div style={{ background: '#FFFBEB', borderRadius: 14, padding: 11, fontSize: 12.5, fontWeight: 700, color: '#78350F', lineHeight: 1.55 }}>
                • कुल दाने (अनुमान): {grainResult.totalSeeds.toLocaleString('en-IN')}<br />
                • संभावित पौधे ({grainResult.germPct}% अंकुरण): {grainResult.expectedPlants.toLocaleString('en-IN')}<br />
                • बुवाई दूरी: {grainResult.spacingNote}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="stack-sm">
          {/* Transparent FAO AquaCrop-style water budget */}
          <div className="card stack-sm">
            <h3 className="section-title">💧 {lang === 'hi' ? 'जल बजट व सिंचाई अनुमान' : 'Water Budget (FAO style)'}</h3>
            <p style={{ fontSize: 12.5, color: '#334155', lineHeight: 1.6 }}>{water.note}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 7, textAlign: 'center' }}>
              <div style={{ background: '#EFF6FF', borderRadius: 14, padding: 9 }}>
                <div style={{ fontWeight: 800, color: '#1D4ED8' }}>{water.et0}</div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>ET0 mm/दिन</div>
              </div>
              <div style={{ background: '#ECFDF3', borderRadius: 14, padding: 9 }}>
                <div style={{ fontWeight: 800, color: '#15803D' }}>{water.kc}</div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>फसल Kc</div>
              </div>
              <div style={{ background: '#FFFBEB', borderRadius: 14, padding: 9 }}>
                <div style={{ fontWeight: 800, color: '#B45309' }}>{water.needMm} mm</div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>दैनिक ज़रूरत</div>
              </div>
            </div>
          </div>

          {/* SoilGrids Regional Estimate */}
          <div className="card stack-sm">
            <div className="row-between">
              <h3 className="section-title">🌱 SoilGrids + NASA POWER</h3>
              <button onClick={loadSoilAndClimate} className="section-link">{loadingEnv ? '...' : '🔄'}</button>
            </div>
            {soil ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 8, textAlign: 'center' }}>
                <div style={{ background: '#F8FAFC', borderRadius: 14, padding: 10 }}>
                  <div style={{ fontSize: 16, fontWeight: 800 }}>{soil.ph ?? '—'}</div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>अनुमानित pH (0–5 cm)</div>
                </div>
                <div style={{ background: '#F8FAFC', borderRadius: 14, padding: 10 }}>
                  <div style={{ fontSize: 16, fontWeight: 800 }}>{soil.soc ?? '—'} g/kg</div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>ऑर्गेनिक कार्बन (SOC)</div>
                </div>
                <div style={{ background: '#F8FAFC', borderRadius: 14, padding: 10 }}>
                  <div style={{ fontSize: 16, fontWeight: 800 }}>{soil.clay ?? '—'}%</div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>चिकनी मिट्टी (Clay)</div>
                </div>
                <div style={{ background: '#F8FAFC', borderRadius: 14, padding: 10 }}>
                  <div style={{ fontSize: 16, fontWeight: 800 }}>{soil.sand ?? '—'}%</div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>रेत (Sand)</div>
                </div>
              </div>
            ) : (
              <p style={{ fontSize: 12, color: '#64748B' }}>{loadingEnv ? 'डेटा लोड हो रहा है...' : 'क्षेत्रीय मिट्टी डेटा इंटरनेट पर उपलब्ध होने पर दिखेगा।'}</p>
            )}
            <p style={{ fontSize: 11, color: '#92400E', fontWeight: 600 }}>
              नोट: यह उपग्रह-आधारित क्षेत्रीय अनुमान है; वास्तविक जाँच के लिए <a href="https://soilhealth.dac.gov.in/" target="_blank" rel="noreferrer" style={{ color: '#15803D' }}>Soil Health Card</a> कराएँ।
            </p>
            {nasa && (
              <div style={{ background: '#E0F2FE', borderRadius: 14, padding: 10, fontSize: 12, fontWeight: 700, color: '#075985' }}>
                🛰️ NASA POWER (पिछले {nasa.days} दिन): कुल बारिश {nasa.totalRainMm} mm (औसत {nasa.avgRainMm} mm/दिन)
              </div>
            )}
          </div>

          <a href="https://dataspace.copernicus.eu/" target="_blank" rel="noreferrer" className="spring-btn btn-soft" style={{ textDecoration: 'none' }}>
            🛰️ Copernicus NDVI / NDMI सैटेलाइट पोर्टल ›
          </a>
        </div>
      )}
    </div>
  );
}
