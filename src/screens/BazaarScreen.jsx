import React, { useState } from 'react';
import { IconSearch } from '../components/Icons';

const CATS = [
  { id: 'all', hi: 'सभी', en: 'All' },
  { id: 'insecticide', hi: 'कीटनाशक', en: 'Insecticide' },
  { id: 'fertilizer', hi: 'उर्वरक/खाद', en: 'Fertilizer' },
  { id: 'seeds', hi: 'बीज', en: 'Seeds' },
  { id: 'organic', hi: 'जैविक', en: 'Organic' },
];

export default function BazaarScreen({ lang, products, onShowToast }) {
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');

  const filtered = (products || []).filter((p) => {
    const matchCat = cat === 'all' || p.category === cat;
    const matchQ = !q.trim() || `${p.name} ${p.brand} ${p.categoryHi}`.toLowerCase().includes(q.toLowerCase());
    return matchCat && matchQ;
  });

  const orderInquiry = (p) => {
    const txt = `नमस्ते, मुझे Ram Agro AI बाज़ार से "${p.name}" (₹${p.price} से) के बारे में जानकारी चाहिए।`;
    onShowToast(lang === 'hi' ? `${p.brand} — व्हाट्सऐप ऑर्डर पूछताछ खुल रही है` : `Opening order inquiry for ${p.name}`);
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
  };

  return (
    <div className="stack screen-in">
      <div className="row-between">
        <h2 style={{ fontSize: 21, fontWeight: 800, color: '#0F172A' }}>{lang === 'hi' ? 'बाज़ार' : 'Agri Bazaar'}</h2>
        <span className="badge treated">{filtered.length} {lang === 'hi' ? 'उत्पाद' : 'items'}</span>
      </div>

      <div className="search-pill">
        <span style={{ color: '#64748B', display: 'inline-flex' }}><IconSearch /></span>
        <input
          placeholder={lang === 'hi' ? 'उत्पाद का नाम, फसल, ब्रांड खोजें...' : 'Search product, crop, brand...'}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="chip-row">
        {CATS.map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)} className={`chip ${cat === c.id ? 'active' : ''}`}>
            {lang === 'hi' ? c.hi : c.en}
          </button>
        ))}
      </div>

      <div className="stack-sm">
        {filtered.map((p) => (
          <div key={p.id} className="product-card" onClick={() => orderInquiry(p)} style={{ cursor: 'pointer' }}>
            <div className="product-thumb" style={{ background: p.color, color: p.accent }}>
              <span style={{ fontSize: 26, marginBottom: 3 }}>
                {p.category === 'seeds' ? '🌾' : p.category === 'fertilizer' ? '🧴' : p.category === 'organic' ? '🌿' : '🧪'}
              </span>
              <span>{p.brand.split(' ')[0]}</span>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>{p.categoryHi} · {p.dose}</div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A', margin: '2px 0', lineHeight: 1.3 }}>{p.name}</div>
              <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>{p.brand}</div>
              <div className="row" style={{ gap: 7, marginTop: 6 }}>
                <span style={{ textDecoration: 'line-through', color: '#94A3B8', fontSize: 12 }}>₹{p.mrp}</span>
                <span className="disc-pill">-{p.discount}%</span>
                <span style={{ fontSize: 15, fontWeight: 800, color: '#14532D' }}>₹{p.price} {lang === 'hi' ? 'से' : '+'}</span>
              </div>
              <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 3 }}>{p.sizes} {lang === 'hi' ? 'आकार उपलब्ध' : 'pack sizes'}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
