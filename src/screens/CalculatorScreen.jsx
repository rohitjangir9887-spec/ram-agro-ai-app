import React, { useState } from 'react';
import { IconBack } from '../components/Icons';
import { CROPS_NPK, UNIT_TO_ACRE } from '../data/agriData';

export default function CalculatorScreen({ lang, initialArea = 1.0, onBack, onOpenMeasure, onBookToken }) {
  const [cropId, setCropId] = useState('paddy');
  const crop = CROPS_NPK.find((c) => c.id === cropId) || CROPS_NPK[0];
  const [nVal, setNVal] = useState(crop.n);
  const [pVal, setPVal] = useState(crop.p);
  const [kVal, setKVal] = useState(crop.k);
  const [editing, setEditing] = useState(false);
  const [area, setArea] = useState(initialArea);
  const [unit, setUnit] = useState('bigha');
  const [result, setResult] = useState(null);

  const onCropChange = (id) => {
    setCropId(id);
    const next = CROPS_NPK.find((c) => c.id === id);
    if (next) {
      setNVal(next.n);
      setPVal(next.p);
      setKVal(next.k);
    }
    setResult(null);
  };

  const calculate = () => {
    const acres = Number(area || 0) * (UNIT_TO_ACRE[unit]?.factor || 1);
    const reqN = (Number(nVal) * acres) / 2.471;
    const reqP = (Number(pVal) * acres) / 2.471;
    const reqK = (Number(kVal) * acres) / 2.471;

    // Standard Indian fertilizer grades: DAP (18% N, 46% P), Urea (46% N), MOP (60% K)
    const dapKg = Math.max(0, reqP / 0.46);
    const nFromDap = dapKg * 0.18;
    const ureaKg = Math.max(0, (reqN - nFromDap) / 0.46);
    const mopKg = Math.max(0, reqK / 0.6);

    setResult({
      acres: acres.toFixed(2),
      ureaKg: Math.round(ureaKg),
      ureaBags: Math.max(1, Math.round((ureaKg / 45) * 10) / 10),
      dapKg: Math.round(dapKg),
      dapBags: Math.max(1, Math.round((dapKg / 50) * 10) / 10),
      mopKg: Math.round(mopKg),
      mopBags: Math.max(0.5, Math.round((mopKg / 50) * 10) / 10),
    });
  };

  return (
    <div className="stack screen-in">
      <div className="page-top">
        <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
        <h2 className="page-title">{lang === 'hi' ? 'उर्वरक कैलकुलेटर' : 'Fertilizer Calculator'}</h2>
        <div style={{ width: 36 }} />
      </div>

      {/* Crop & NPK (Screenshot 2!) */}
      <div className="card stack-sm">
        <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>
          {lang === 'hi' ? 'पोषक तत्वों की मात्रा' : 'Nutrient Ratio (NPK)'}
        </label>
        <select className="select-field" value={cropId} onChange={(e) => onCropChange(e.target.value)}>
          {CROPS_NPK.map((c) => (
            <option key={c.id} value={c.id}>{c.icon} {lang === 'hi' ? c.name : c.nameEn}</option>
          ))}
        </select>

        <div className="row-between" style={{ marginTop: 4 }}>
          {editing ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 7, flex: 1 }}>
              <input className="input-field" type="number" value={nVal} onChange={(e) => setNVal(e.target.value)} aria-label="N" />
              <input className="input-field" type="number" value={pVal} onChange={(e) => setPVal(e.target.value)} aria-label="P" />
              <input className="input-field" type="number" value={kVal} onChange={(e) => setKVal(e.target.value)} aria-label="K" />
            </div>
          ) : (
            <div className="row" style={{ gap: 8 }}>
              <span style={{ background: '#F1F5F9', padding: '7px 12px', borderRadius: 12, fontSize: 12.5, fontWeight: 800 }}>N {nVal}</span>
              <span style={{ background: '#F1F5F9', padding: '7px 12px', borderRadius: 12, fontSize: 12.5, fontWeight: 800 }}>P {pVal}</span>
              <span style={{ background: '#F1F5F9', padding: '7px 12px', borderRadius: 12, fontSize: 12.5, fontWeight: 800 }}>K {kVal}</span>
            </div>
          )}
          <button onClick={() => setEditing((v) => !v)} className="section-link">
            {editing ? (lang === 'hi' ? 'सहेजें' : 'Done') : (lang === 'hi' ? 'संपादित करें' : 'Edit')}
          </button>
        </div>
      </div>

      {/* Field Size & Unit */}
      <div className="card stack-sm">
        <div className="row-between">
          <span style={{ fontSize: 14, fontWeight: 800 }}>{lang === 'hi' ? 'खेत का आकार' : 'Field Size'}</span>
          <button onClick={onOpenMeasure} className="section-link">📏 {lang === 'hi' ? 'मापें' : 'Measure'}</button>
        </div>

        <div className="row-between" style={{ gap: 14 }}>
          <button
            onClick={() => setArea((v) => Math.max(0.5, Number((v - 0.5).toFixed(1))))}
            className="spring-btn"
            style={{ width: 48, height: 48, borderRadius: 99, background: '#E0F2FE', color: '#0369A1', fontSize: 22, fontWeight: 800 }}
          >−</button>
          <div style={{ flex: 1, background: '#F8FAFC', borderRadius: 18, padding: '12px 8px', textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A' }}>{Number(area).toFixed(1)}</div>
            <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 700 }}>{UNIT_TO_ACRE[unit].label}</div>
          </div>
          <button
            onClick={() => setArea((v) => Number((v + 0.5).toFixed(1)))}
            className="spring-btn"
            style={{ width: 48, height: 48, borderRadius: 99, background: '#E0F2FE', color: '#0369A1', fontSize: 22, fontWeight: 800 }}
          >+</button>
        </div>

        <div className="chip-row" style={{ marginTop: 4 }}>
          {Object.entries(UNIT_TO_ACRE).map(([k, info]) => (
            <button key={k} onClick={() => setUnit(k)} className={`chip ${unit === k ? 'active' : ''}`}>
              {info.label}
            </button>
          ))}
        </div>

        <button onClick={calculate} className="spring-btn btn-primary" style={{ marginTop: 6 }}>
          🧮 {lang === 'hi' ? 'गणना करें' : 'Calculate'}
        </button>
      </div>

      {/* Results */}
      {result && (
        <div className="card stack-sm screen-in">
          <h3 className="section-title">{lang === 'hi' ? 'आवश्यक खाद मात्रा' : 'Recommended Fertilizer'}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center' }}>
            <div style={{ background: '#EFF6FF', borderRadius: 16, padding: 11 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#1E3A8A' }}>{lang === 'hi' ? 'यूरिया' : 'Urea'}</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: '#1D4ED8', margin: '3px 0' }}>{result.ureaKg} kg</div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#475569' }}>~{result.ureaBags} {lang === 'hi' ? 'बोरी' : 'bags'}</div>
            </div>
            <div style={{ background: '#ECFDF3', borderRadius: 16, padding: 11 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#14532D' }}>DAP</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: '#15803D', margin: '3px 0' }}>{result.dapKg} kg</div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#475569' }}>~{result.dapBags} {lang === 'hi' ? 'बोरी' : 'bags'}</div>
            </div>
            <div style={{ background: '#FFFBEB', borderRadius: 16, padding: 11 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#78350F' }}>MOP</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: '#B45309', margin: '3px 0' }}>{result.mopKg} kg</div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#475569' }}>~{result.mopBags} {lang === 'hi' ? 'बोरी' : 'bags'}</div>
            </div>
          </div>
          <button onClick={() => onBookToken({ crop: crop.name, area, unit: UNIT_TO_ACRE[unit].label, bags: Math.ceil(result.ureaBags) })} className="spring-btn btn-soft">
            🎫 {lang === 'hi' ? 'खाद QR टोकन बुक करें' : 'Generate Fertilizer QR Token'}
          </button>
        </div>
      )}
    </div>
  );
}
