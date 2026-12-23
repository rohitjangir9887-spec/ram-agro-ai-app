import React, { useEffect, useState } from 'react';
import { IconSearch } from '../components/Icons';
import { db } from '../db/offlineDb';

export default function ReportsScreen({ lang, reports, onOpenReport }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [savedPlots, setSavedPlots] = useState([]);

  useEffect(() => {
    db.plots.orderBy('id').reverse().toArray().then(setSavedPlots).catch(() => {});
  }, []);

  const filtered = (reports || []).filter((r) => {
    const okC = cat === 'all' || r.category === cat;
    const okQ = !q.trim() || `${r.diseaseName} ${r.crop} ${r.location}`.toLowerCase().includes(q.toLowerCase());
    return okC && okQ;
  });

  return (
    <div className="stack screen-in">
      <div className="row-between">
        <h2 style={{ fontSize: 21, fontWeight: 800, color: '#0F172A' }}>{lang === 'hi' ? 'मेरी रिपोर्ट्स' : 'My Reports'}</h2>
        <span className="badge treated">✓ {lang === 'hi' ? 'ऑफ़लाइन उपलब्ध' : 'Offline Ready'}</span>
      </div>

      <div className="search-pill">
        <span style={{ color: '#64748B', display: 'inline-flex' }}><IconSearch /></span>
        <input
          placeholder={lang === 'hi' ? 'फसल या रोग खोजें...' : 'Search crop or disease...'}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="chip-row">
        {[['all', 'सभी', 'All'], ['disease', 'रोग', 'Diseases'], ['pest', 'कीट', 'Pests'], ['nutrient', 'पोषण', 'Nutrients'], ['weed', 'खरपतवार', 'Weeds']].map(([id, hi, en]) => (
          <button key={id} onClick={() => setCat(id)} className={`chip ${cat === id ? 'active' : ''}`}>
            {lang === 'hi' ? hi : en}
          </button>
        ))}
      </div>

      <div className="stack-sm">
        {filtered.map((r) => (
          <button
            key={r.id}
            onClick={() => onOpenReport(r)}
            className="card spring-tile"
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', padding: 13 }}
          >
            <div style={{ width: 54, height: 54, borderRadius: 15, overflow: 'hidden', background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, flexShrink: 0 }}>
              {r.imageUrl ? <img src={r.imageUrl} alt={r.diseaseName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '🌿'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A' }}>{r.diseaseName}</div>
              <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600, marginTop: 2 }}>{r.crop} · {r.location}</div>
            </div>
            <span className={`badge ${r.severity || 'moderate'}`}>
              {r.severity === 'treated' ? (lang === 'hi' ? 'ठीक' : 'Done') : r.severity === 'high' ? (lang === 'hi' ? 'गंभीर' : 'High') : (lang === 'hi' ? 'मध्यम' : 'Mod')}
            </span>
          </button>
        ))}
        {filtered.length === 0 && (
          <div className="card" style={{ textAlign: 'center', color: '#64748B', fontSize: 13 }}>
            {lang === 'hi' ? 'अभी कोई रिपोर्ट नहीं मिली।' : 'No matching reports found.'}
          </div>
        )}
      </div>

      {/* Offline Saved Plot QRs from Dexie.js */}
      {savedPlots.length > 0 && (
        <div className="stack-sm" style={{ marginTop: 6 }}>
          <h3 className="section-title">📍 {lang === 'hi' ? 'सेव किए गए खेत (Plot QR)' : 'Saved Plots (QR)'}</h3>
          {savedPlots.map((p) => (
            <div key={p.id} className="card row-between" style={{ padding: '12px 14px' }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#14532D' }}>{p.plotCode}</div>
                <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>{p.areaBigha} बीघा · {p.areaAcre} एकड़</div>
              </div>
              <span className="badge treated">Offline</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
