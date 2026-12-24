import React, { useState } from 'react';
import { RefreshCw, ExternalLink } from 'lucide-react';
import { AppHeader, PrimaryButton, StatusBadge } from '../components/ui/UiKit';
import { db } from '../db/offlineDb';
import { fetchNasaPowerHistory, fetchSoilGridsEstimate, estimateWaterBudget } from '../services/zeroCostApis';

const SEED_SPECS = {
  गेहूँ: { seedRatePerAcreKg: 40, seedsPerGram: 25, germPct: 90, spacingNote: 'पंक्ति 20–22 cm' },
  सरसों: { seedRatePerAcreKg: 1.5, seedsPerGram: 220, germPct: 88, spacingNote: 'पंक्ति 30 cm' },
  बाजरा: { seedRatePerAcreKg: 2.0, seedsPerGram: 120, germPct: 85, spacingNote: 'पंक्ति 45 cm' },
  चना: { seedRatePerAcreKg: 30, seedsPerGram: 4.5, germPct: 88, spacingNote: 'पंक्ति 30 cm' },
  टमाटर: { seedRatePerAcreKg: 0.12, seedsPerGram: 320, germPct: 85, spacingNote: '60×45 cm' },
  धान: { seedRatePerAcreKg: 10, seedsPerGram: 40, germPct: 90, spacingNote: '20×15 cm' },
};

export default function GrainCalcScreen({ lang, coords, weather, onBack, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [tab, setTab] = useState('grain');
  const [crop, setCrop] = useState('गेहूँ');
  const [bigha, setBigha] = useState(2);
  const [sampleGrams, setSampleGrams] = useState(10);
  const [sampleCount, setSampleCount] = useState(250);
  const [grainResult, setGrainResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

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
    if (bigha <= 0 || sampleGrams <= 0 || sampleCount <= 0) {
      setErrorMsg(t('कृपया शून्य से बड़ी सही संख्याएँ भरें।', 'Enter valid positive numbers.'));
      return;
    }
    setErrorMsg('');
    const spec = SEED_SPECS[crop] || SEED_SPECS.गेहूँ;
    const acre = Number(bigha) * 0.625;
    const seedKg = Number((spec.seedRatePerAcreKg * acre).toFixed(2));
    const measuredPerGram = sampleCount / sampleGrams;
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
    onShowToast(t('दाना हिसाब ऑफ़लाइन सेव हुआ', 'Seed calculation saved offline'));
  };

  const loadEnv = async () => {
    setLoadingEnv(true);
    if (!Number.isFinite(coords?.lat)||!Number.isFinite(coords?.lng)){setLoadingEnv(false);onShowToast(t('पहले GPS लोकेशन चुनें','Choose a GPS location first'));return;}
    const [s, n] = await Promise.all([
      fetchSoilGridsEstimate(coords.lat, coords.lng),
      fetchNasaPowerHistory(coords.lat, coords.lng),
    ]);
    setSoil(s);
    setNasa(n);
    setLoadingEnv(false);
  };

  const areaSqm = Math.max(0, Number(bigha || 0)) * 2529.285;

  return (
    <div className="stack screen-in">
      <AppHeader title={t('दाना हिसाब व मिट्टी-जल', 'Seed, Soil & Water')} onBack={onBack} />

      <div className="ra-seg three">
        <button className={tab === 'grain' ? 'active' : ''} onClick={() => setTab('grain')}>{t('दाना हिसाब', 'Seeds')}</button>
        <button className={tab === 'soil' ? 'active' : ''} onClick={() => { setTab('soil'); if (!soil && !nasa) loadEnv(); }}>{t('मिट्टी व जल', 'Soil/Water')}</button>
        <button className={tab === 'area' ? 'active' : ''} onClick={() => setTab('area')}>{t('रकबा बदलें', 'Area')}</button>
      </div>

      {tab === 'grain' && (
        <div className="stack-sm">
          <section className="ra-card stack-sm">
            <div>
              <label className="ra-label">{t('फ़सल चुनें', 'Crop')}</label>
              <select className="ra-select" value={crop} onChange={(e) => { setCrop(e.target.value); setSampleCount(Math.round((SEED_SPECS[e.target.value]?.seedsPerGram || 25) * sampleGrams)); }}>
                {Object.keys(SEED_SPECS).map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <div>
              <label className="ra-label">{t('खेत का क्षेत्रफल (पक्का बीघा)', 'Field Area (Pucca Bigha)')}</label>
              <input className="ra-input" type="number" step="0.5" min="0.1" value={bigha} onChange={(e) => setBigha(Number(e.target.value))} />
            </div>
            <div className="grid-2">
              <div>
                <label className="ra-label">{t('सैंपल वजन (ग्राम)', 'Sample (g)')}</label>
                <input className="ra-input" type="number" min="1" value={sampleGrams} onChange={(e) => setSampleGrams(Number(e.target.value))} />
              </div>
              <div>
                <label className="ra-label">{t('गिने गए दाने', 'Counted Grains')}</label>
                <input className="ra-input" type="number" min="1" value={sampleCount} onChange={(e) => setSampleCount(Number(e.target.value))} />
              </div>
            </div>
            {errorMsg && <div className="ra-badge error">{errorMsg}</div>}
            <PrimaryButton onClick={calcGrain}>{t('दाना व बीज मात्रा निकालें', 'Calculate Seed Requirement')}</PrimaryButton>
          </section>

          {grainResult && (
            <section className="ra-card yellow-pale stack-sm screen-in">
              <div className="ra-card-title">{grainResult.crop} — {grainResult.bigha} {t('बीघा अनुमान', 'Bigha Estimate')}</div>
              <div className="grid-2" style={{ textAlign: 'center' }}>
                <div className="ra-card" style={{ padding: 10 }}>
                  <div className="ra-meta">{t('कुल बीज', 'Total Seed')}</div>
                  <div className="tabular" style={{ fontSize: 20, fontWeight: 700, color: 'var(--primary)' }}>{grainResult.seedKg} kg</div>
                </div>
                <div className="ra-card" style={{ padding: 10 }}>
                  <div className="ra-meta">{t('दाने / ग्राम', 'Grains / g')}</div>
                  <div className="tabular" style={{ fontSize: 20, fontWeight: 700 }}>{grainResult.measuredPerGram}</div>
                </div>
              </div>
              <div className="ra-card-sub" style={{ lineHeight: 1.65 }}>
                • {t('कुल दाने (अनुमान)', 'Est. total grains')}: <strong className="tabular">{grainResult.totalSeeds.toLocaleString('en-IN')}</strong><br />
                • {t(`संभावित पौधे (${grainResult.germPct}% अंकुरण)`, `Est. plants (${grainResult.germPct}% germ.)`)}: <strong className="tabular">{grainResult.expectedPlants.toLocaleString('en-IN')}</strong><br />
                • {t('दूरी संदर्भ', 'Row spacing')}: {grainResult.spacingNote}
              </div>
            </section>
          )}
        </div>
      )}

      {tab === 'soil' && (
        <div className="stack-sm">
          <section className="ra-card sky stack-sm">
            <div className="ra-card-title">{t('जल बजट अनुमान (FAO-style)', 'Water Budget Estimate')}</div>
            <p className="ra-card-sub">{water.note}</p>
            <div className="grid-3" style={{ textAlign: 'center' }}>
              <div className="ra-card" style={{ padding: 8 }}><div className="tabular" style={{ fontWeight: 700 }}>{water.et0}</div><div className="ra-meta" style={{ fontSize: 10.5 }}>ET0 mm/d</div></div>
              <div className="ra-card" style={{ padding: 8 }}><div className="tabular" style={{ fontWeight: 700 }}>{water.kc}</div><div className="ra-meta" style={{ fontSize: 10.5 }}>Kc</div></div>
              <div className="ra-card" style={{ padding: 8 }}><div className="tabular" style={{ fontWeight: 700 }}>{water.needMm} mm</div><div className="ra-meta" style={{ fontSize: 10.5 }}>{t('आवश्यकता', 'Need')}</div></div>
            </div>
          </section>

          <section className="ra-card stack-sm">
            <div className="row-between">
              <div className="ra-card-title">SoilGrids + NASA POWER</div>
              <button onClick={loadEnv} className="btn-reset ra-icon-btn" style={{ minWidth: 32, minHeight: 32 }} aria-label="Refresh">
                <RefreshCw size={16} />
              </button>
            </div>
            {soil ? (
              <div className="grid-2" style={{ textAlign: 'center' }}>
                <div className="ra-card sand" style={{ padding: 9 }}><div className="tabular" style={{ fontWeight: 700 }}>{soil.ph ?? '—'}</div><div className="ra-meta">pH (0–5 cm)</div></div>
                <div className="ra-card sand" style={{ padding: 9 }}><div className="tabular" style={{ fontWeight: 700 }}>{soil.soc ?? '—'} g/kg</div><div className="ra-meta">SOC</div></div>
                <div className="ra-card sand" style={{ padding: 9 }}><div className="tabular" style={{ fontWeight: 700 }}>{soil.clay ?? '—'}%</div><div className="ra-meta">Clay</div></div>
                <div className="ra-card sand" style={{ padding: 9 }}><div className="tabular" style={{ fontWeight: 700 }}>{soil.sand ?? '—'}%</div><div className="ra-meta">Sand</div></div>
              </div>
            ) : (
              <p className="ra-card-sub">{loadingEnv ? t('लोड हो रहा है...', 'Loading...') : t('डेटा इंटरनेट पर उपलब्ध होगा।', 'Requires internet to fetch estimates.')}</p>
            )}
            <StatusBadge tone="warning">{t('क्षेत्रीय अनुमान — असली जाँच हेतु SHC कराएँ', 'Regional estimate — verify via Soil Health Card')}</StatusBadge>
            {nasa && (
              <div className="ra-card mint" style={{ padding: 10, fontSize: 12.5 }}>
                NASA POWER ({nasa.days} {t('दिन', 'days')}): <strong className="tabular">{nasa.totalRainMm} mm</strong> ({t('औसत', 'avg')} {nasa.avgRainMm} mm/d)
              </div>
            )}
          </section>

          <a href="https://soilhealth.dac.gov.in/" target="_blank" rel="noreferrer" className="ra-btn outline">
            <span>{t('Soil Health Card पोर्टल', 'Soil Health Card Portal')}</span> <ExternalLink size={14} />
          </a>
        </div>
      )}

      {tab === 'area' && (
        <section className="ra-card stack-sm">
          <label className="ra-label">{t('पक्का बीघा (राजस्थान: 2529.29 m²)', 'Pucca Bigha (2529.29 m²)')}</label>
          <input className="ra-input tabular" type="number" step="0.25" min="0" value={bigha} onChange={(e) => setBigha(Number(e.target.value))} />
          <div className="grid-2" style={{ textAlign: 'center' }}>
            <div className="ra-card sage" style={{ padding: 10 }}><div className="tabular" style={{ fontSize: 18, fontWeight: 700 }}>{(areaSqm / 4046.8564).toFixed(2)}</div><div className="ra-meta">{t('एकड़', 'Acre')}</div></div>
            <div className="ra-card sky" style={{ padding: 10 }}><div className="tabular" style={{ fontSize: 18, fontWeight: 700 }}>{(areaSqm / 10000).toFixed(2)}</div><div className="ra-meta">{t('हेक्टेयर', 'Hectare')}</div></div>
            <div className="ra-card yellow-pale" style={{ padding: 10 }}><div className="tabular" style={{ fontSize: 18, fontWeight: 700 }}>{(areaSqm / 1618.74).toFixed(2)}</div><div className="ra-meta">{t('कच्चा बीघा', 'Kachha Bigha')}</div></div>
            <div className="ra-card sand" style={{ padding: 10 }}><div className="tabular" style={{ fontSize: 18, fontWeight: 700 }}>{Math.round(areaSqm)}</div><div className="ra-meta">m²</div></div>
          </div>
        </section>
      )}
    </div>
  );
}
