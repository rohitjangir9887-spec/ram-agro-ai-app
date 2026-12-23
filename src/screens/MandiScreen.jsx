import React, { useState } from 'react';
import { IconBack, IconSearch } from '../components/Icons';

export default function MandiScreen({ lang, items, source, onBack }) {
  const [q, setQ] = useState('');
  const [market, setMarket] = useState('all');

  const markets = ['all', ...Array.from(new Set((items || []).map((i) => i.market)))];
  const filtered = (items || []).filter((m) => {
    const okM = market === 'all' || m.market === market;
    const okQ = !q.trim() || `${m.commodity} ${m.market} ${m.commodityEn || ''}`.toLowerCase().includes(q.toLowerCase());
    return okM && okQ;
  });

  return (
    <div className="stack screen-in">
      <div className="page-top">
        <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
        <h2 className="page-title">{lang === 'hi' ? 'लाइव मंडी भाव' : 'Live Mandi Rates'}</h2>
        <span className="badge treated">{source === 'data.gov.in' ? 'LIVE' : 'RJ'}</span>
      </div>

      <div className="search-pill">
        <span style={{ color: '#64748B', display: 'inline-flex' }}><IconSearch /></span>
        <input
          placeholder={lang === 'hi' ? 'फसल या मंडी खोजें (गेहूँ, सीकर...)' : 'Search crop or mandi...'}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="chip-row">
        {markets.map((m) => (
          <button key={m} onClick={() => setMarket(m)} className={`chip ${market === m ? 'active' : ''}`}>
            {m === 'all' ? (lang === 'hi' ? 'सभी मंडियाँ' : 'All Mandis') : m}
          </button>
        ))}
      </div>

      <div className="mandi-card">
        <div className="mandi-banner">
          <span>📈 {lang === 'hi' ? 'मार्केट व्यू' : 'Market View'}</span>
          <span style={{ fontSize: 11, opacity: 0.9 }}>{filtered.length} {lang === 'hi' ? 'भाव' : 'rates'}</span>
        </div>
        {filtered.map((m) => {
          const cls = m.change > 0 ? 'up' : m.change < 0 ? 'down' : 'flat';
          const arrow = m.change > 0 ? '↑' : m.change < 0 ? '↓' : '↔';
          return (
            <div key={m.id} className="mandi-row">
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0F172A' }}>{m.commodity}</div>
                <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>{m.market} · {m.date}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="mandi-price">₹ {m.price} / {m.unit || 'Q'}</div>
                <span className={`mandi-change ${cls}`}>{arrow} {Math.abs(m.change || 0).toFixed(2)}%</span>
              </div>
            </div>
          );
        })}
      </div>
      <a href="https://www.enam.gov.in/web/dashboard/live_price" target="_blank" rel="noreferrer" className="spring-btn btn-soft" style={{ textDecoration: 'none' }}>
        🏛️ {lang === 'hi' ? 'e-NAM आधिकारिक लाइव भाव से मिलान करें ›' : 'Verify Live Rates on e-NAM ›'}
      </a>
    </div>
  );
}
