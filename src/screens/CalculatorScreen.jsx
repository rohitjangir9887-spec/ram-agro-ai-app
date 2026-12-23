import React, { useState } from 'react';
import { MapPin, Share2, QrCode, Minus, Plus } from 'lucide-react';
import { AppHeader, PrimaryButton } from '../components/ui/UiKit';
import { CROPS_NPK, UNIT_TO_ACRE } from '../data/agriData';
import { db } from '../db/offlineDb';

export default function CalculatorScreen({ lang, initialArea = 1.0, onBack, onOpenMeasure, onBookToken, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [cropId, setCropId] = useState('wheat');
  const crop = CROPS_NPK.find((c) => c.id === cropId) || CROPS_NPK[0];
  const [nVal, setNVal] = useState(crop.n);
  const [pVal, setPVal] = useState(crop.p);
  const [kVal, setKVal] = useState(crop.k);
  const [editing, setEditing] = useState(false);
  const [area, setArea] = useState(Number(initialArea) || 1.0);
  const [unit, setUnit] = useState('bigha');
  const [result, setResult] = useState(null);

  const onCropChange = (id) => {
    setCropId(id);
    const next = CROPS_NPK.find((c) => c.id === id);
    if (next) { setNVal(next.n); setPVal(next.p); setKVal(next.k); }
    setResult(null);
  };

  const calculate = async () => {
    const acres = Math.max(0.05, Number(area || 0)) * (UNIT_TO_ACRE[unit]?.factor || 1);
    const reqN = (Math.max(0, Number(nVal)) * acres) / 2.471;
    const reqP = (Math.max(0, Number(pVal)) * acres) / 2.471;
    const reqK = (Math.max(0, Number(kVal)) * acres) / 2.471;

    const dapKg = Math.max(0, reqP / 0.46);
    const nFromDap = dapKg * 0.18;
    const ureaKg = Math.max(0, (reqN - nFromDap) / 0.46);
    const mopKg = Math.max(0, reqK / 0.6);

    const out = {
      crop: lang === 'en' ? crop.nameEn : crop.name,
      area,
      unitLabel: UNIT_TO_ACRE[unit].label,
      ureaKg: Math.round(ureaKg),
      ureaBags: Number((ureaKg / 45).toFixed(1)),
      dapKg: Math.round(dapKg),
      dapBags: Number((dapKg / 50).toFixed(1)),
      mopKg: Math.round(mopKg),
      mopBags: Number((mopKg / 50).toFixed(1)),
    };
    setResult(out);
    await db.calculations.add({ type: 'npk', crop: crop.name, ...out, createdAt: new Date().toISOString() }).catch(() => {});
    onShowToast?.(t('खाद गणना सेव हो गई', 'Calculation saved offline'));
  };

  const share = () => {
    if (!result) return;
    const txt = `Ram Agro AI — खाद गणना\nफ़सल: ${result.crop} (${result.area} ${result.unitLabel})\nयूरिया: ${result.ureaKg} kg (~${result.ureaBags} बोरी)\nDAP: ${result.dapKg} kg (~${result.dapBags} बोरी)\nMOP: ${result.mopKg} kg (~${result.mopBags} बोरी)`;
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
  };

  return (
    <div className="stack screen-in">
      <AppHeader title={t('खाद गणना (NPK)', 'Fertilizer Calculator')} onBack={onBack} />

      <section className="ra-card stack-sm">
        <label className="ra-label">{t('फ़सल चुनें', 'Select Crop')}</label>
        <select className="ra-select" value={cropId} onChange={(e) => onCropChange(e.target.value)}>
          {CROPS_NPK.map((c) => <option key={c.id} value={c.id}>{lang === 'en' ? c.nameEn : c.name}</option>)}
        </select>

        <div className="row-between" style={{ marginTop: 4 }}>
          {editing ? (
            <div className="grid-3" style={{ flex: 1 }}>
              <div><label className="ra-label">N</label><input className="ra-input" type="number" value={nVal} onChange={(e) => setNVal(e.target.value)} /></div>
              <div><label className="ra-label">P</label><input className="ra-input" type="number" value={pVal} onChange={(e) => setPVal(e.target.value)} /></div>
              <div><label className="ra-label">K</label><input className="ra-input" type="number" value={kVal} onChange={(e) => setKVal(e.target.value)} /></div>
            </div>
          ) : (
            <div className="row" style={{ gap: 6 }}>
              <span className="ra-badge neutral tabular">N {nVal}</span>
              <span className="ra-badge neutral tabular">P {pVal}</span>
              <span className="ra-badge neutral tabular">K {kVal}</span>
            </div>
          )}
          <button onClick={() => setEditing((v) => !v)} className="btn-reset ra-section-link">
            {editing ? t('पूर्ण', 'Done') : t('बदलें', 'Edit')}
          </button>
        </div>
      </section>

      <section className="ra-card stack-sm">
        <div className="row-between">
          <span className="ra-card-title">{t('खेत का आकार', 'Field Size')}</span>
          <button onClick={onOpenMeasure} className="btn-reset ra-section-link">
            <MapPin size={14} /> {t('नक्शे पर मापें', 'Measure')}
          </button>
        </div>

        <div className="row-between" style={{ gap: 12 }}>
          <button onClick={() => setArea((v) => Math.max(0.5, Number((v - 0.5).toFixed(1))))} className="btn-reset" style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--surface-2)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-label="Decrease">
            <Minus size={18} />
          </button>
          <div style={{ flex: 1, textAlign: 'center' }}>
            <input
              type="number"
              step="0.5"
              min="0.1"
              value={area}
              onChange={(e) => setArea(Number(e.target.value))}
              className="ra-input tabular"
              style={{ textAlign: 'center', fontSize: 22, fontWeight: 700, padding: '8px' }}
              aria-label="Field size"
            />
          </div>
          <button onClick={() => setArea((v) => Number((v + 0.5).toFixed(1)))} className="btn-reset" style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--surface-2)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-label="Increase">
            <Plus size={18} />
          </button>
        </div>

        <div className="ra-chips">
          {Object.entries(UNIT_TO_ACRE).map(([k, info]) => (
            <button key={k} onClick={() => setUnit(k)} className={`btn-reset ra-chip ${unit === k ? 'active' : ''}`}>
              {info.label}
            </button>
          ))}
        </div>

        <PrimaryButton onClick={calculate}>{t('गणना करें', 'Calculate')}</PrimaryButton>
      </section>

      {result && (
        <section className="ra-card sage stack-sm screen-in">
          <div className="row-between">
            <h2 className="ra-card-title">{t('आवश्यक खाद मात्रा', 'Recommended Fertilizer')}</h2>
            <button onClick={share} className="btn-reset ra-icon-btn" style={{ minWidth: 34, minHeight: 34 }} aria-label="Share"><Share2 size={17} /></button>
          </div>
          <div style={{ background: 'var(--surface)', borderRadius: 12, padding: '4px 12px', border: '1px solid var(--border)' }}>
            <div className="ra-row-item">
              <div><div style={{ fontWeight: 600 }}>{t('यूरिया (46% N)', 'Urea (46% N)')}</div><div className="ra-meta">{t('45 kg बोरी', '45 kg bag')}</div></div>
              <div style={{ textAlign: 'right' }}><div className="tabular" style={{ fontWeight: 700 }}>{result.ureaKg} kg</div><div className="ra-meta tabular">~{result.ureaBags} {t('बोरी', 'bags')}</div></div>
            </div>
            <div className="ra-row-item">
              <div><div style={{ fontWeight: 600 }}>DAP (18-46-0)</div><div className="ra-meta">{t('50 kg बोरी', '50 kg bag')}</div></div>
              <div style={{ textAlign: 'right' }}><div className="tabular" style={{ fontWeight: 700 }}>{result.dapKg} kg</div><div className="ra-meta tabular">~{result.dapBags} {t('बोरी', 'bags')}</div></div>
            </div>
            <div className="ra-row-item">
              <div><div style={{ fontWeight: 600 }}>MOP (60% K)</div><div className="ra-meta">{t('50 kg बोरी', '50 kg bag')}</div></div>
              <div style={{ textAlign: 'right' }}><div className="tabular" style={{ fontWeight: 700 }}>{result.mopKg} kg</div><div className="ra-meta tabular">~{result.mopBags} {t('बोरी', 'bags')}</div></div>
            </div>
          </div>
          <div className="ra-meta">{t('नोट: वास्तविक मात्रा Soil Health Card रिपोर्ट अनुसार समायोजित करें।', 'Adjust using your Soil Health Card report.')}</div>
          <PrimaryButton variant="dark" compact onClick={() => onBookToken({ crop: crop.name, area, unit: UNIT_TO_ACRE[unit].label, bags: Math.max(1, Math.ceil(result.ureaBags)) })}>
            <QrCode size={16} /> {t('स्थानीय QR टोकन बनाएँ', 'Generate Local QR Token')}
          </PrimaryButton>
        </section>
      )}
    </div>
  );
}
