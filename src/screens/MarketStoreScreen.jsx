import React, { useMemo, useState } from 'react';
import {
  IconSearch,
  IconUser,
  IconBottle,
  IconBag,
  IconSeed,
  IconLeaf,
  IconPin,
} from '../components/Icons';

const STORE_CATS = [
  { id: 'all', hi: 'सभी', en: 'All' },
  { id: 'insecticide', hi: 'कीटनाशक', en: 'Insecticide' },
  { id: 'fertilizer', hi: 'खाद / उर्वरक', en: 'Fertilizer' },
  { id: 'seeds', hi: 'बीज', en: 'Seeds' },
  { id: 'organic', hi: 'जैविक', en: 'Organic' },
];

function ProductIcon({ category }) {
  if (category === 'fertilizer') return <IconBottle size={22} />;
  if (category === 'seeds') return <IconSeed size={22} />;
  if (category === 'organic') return <IconLeaf size={22} />;
  return <IconBag size={22} />;
}

export default function MarketStoreScreen({
  lang,
  initialTab = 'mandi',
  mandiItems,
  mandiSource,
  products,
  dealers,
  cart = {},
  onAddToCart,
  onDecCart,
  onOpenProfile,
}) {
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [cat, setCat] = useState('all');
  const [expandedMandi, setExpandedMandi] = useState(null);

  const cities = useMemo(
    () => ['all', ...Array.from(new Set((mandiItems || []).map((m) => m.market)))],
    [mandiItems]
  );

  const filteredMandi = useMemo(
    () =>
      (mandiItems || []).filter((m) => {
        const okCity = city === 'all' || m.market === city;
        const okQ =
          !query.trim() ||
          `${m.commodity} ${m.commodityEn || ''} ${m.market}`.toLowerCase().includes(query.toLowerCase());
        return okCity && okQ;
      }),
    [mandiItems, city, query]
  );

  const filteredProducts = useMemo(
    () =>
      (products || []).filter((p) => {
        const okCat = cat === 'all' || p.category === cat;
        const okQ =
          !query.trim() ||
          `${p.name} ${p.brand} ${p.categoryHi}`.toLowerCase().includes(query.toLowerCase());
        return okCat && okQ;
      }),
    [products, cat, query]
  );

  const filteredDealers = useMemo(
    () =>
      (dealers || []).filter(
        (d) =>
          !query.trim() ||
          `${d.name} ${d.address} ${d.type}`.toLowerCase().includes(query.toLowerCase())
      ),
    [dealers, query]
  );

  // Recommended quick inputs shown at bottom of Mandi tab (exact mockup layout!)
  const recommended = useMemo(() => (products || []).filter((p) => p.id === 'p4' || p.id === 'p1' || p.id === 'p7').slice(0, 2), [products]);

  const addToCart = (product) => onAddToCart?.(product);
  const decCart = (id) => onDecCart?.(id);

  const cartCount = useMemo(() => Object.values(cart).reduce((a, b) => a + b, 0), [cart]);

  return (
    <div className="screen-in" style={{ paddingBottom: cartCount > 0 ? 96 : 16 }}>
      {/* Clean Flat Top Bar (exact ramagro_2d_mandi_bazaar style) */}
      <div className="row-between" style={{ padding: '4px 0 12px' }}>
        <h1 style={{ fontSize: 21, fontWeight: 700, color: '#111827', letterSpacing: '-0.02em' }}>
          {lang === 'hi' ? 'बाज़ार व मंडी' : 'Market & Store'}
        </h1>
        <div className="row" style={{ gap: 4 }}>
          <button
            onClick={() => document.getElementById('market-search-input')?.focus()}
            className="icon-circle-btn flat-btn"
            aria-label="Search"
          >
            <IconSearch size={20} />
          </button>
          <button onClick={onOpenProfile} className="icon-circle-btn flat-btn" aria-label="Profile">
            <IconUser size={20} />
          </button>
        </div>
      </div>

      {/* Flat Rounded Search Bar */}
      <div className="search-pill" style={{ marginBottom: 8 }}>
        <span style={{ color: '#5F6368', display: 'inline-flex' }}><IconSearch size={18} /></span>
        <input
          id="market-search-input"
          placeholder={lang === 'hi' ? 'फसल, बीज या खाद खोजें...' : 'Search crops, seeds or fertilizers...'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button onClick={() => setQuery('')} className="flat-btn" style={{ color: '#5F6368', fontSize: 13, fontWeight: 600 }}>
            ✕
          </button>
        )}
      </div>

      {/* Classic Material 3 Underline Tab Bar */}
      <div className="m3-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'mandi'} onClick={() => setTab('mandi')} className={`m3-tab ${tab === 'mandi' ? 'active' : ''}`}>
          {lang === 'hi' ? 'मंडी भाव' : 'Mandi Rates'}
        </button>
        <button role="tab" aria-selected={tab === 'bazaar'} onClick={() => setTab('bazaar')} className={`m3-tab ${tab === 'bazaar' ? 'active' : ''}`}>
          {lang === 'hi' ? 'बाज़ार' : 'Bazaar'}
        </button>
        <button role="tab" aria-selected={tab === 'dealers'} onClick={() => setTab('dealers')} className={`m3-tab ${tab === 'dealers' ? 'active' : ''}`}>
          {lang === 'hi' ? 'डीलर' : 'Dealers'}
        </button>
      </div>

      {/* ==================== TAB 1: MANDI RATES ==================== */}
      {tab === 'mandi' && (
        <div className="screen-in" style={{ paddingTop: 14 }}>
          <div className="chip-row" style={{ marginBottom: 8 }}>
            {cities.map((c) => (
              <button key={c} onClick={() => setCity(c)} className={`chip ${city === c ? 'active' : ''}`}>
                {c === 'all' ? (lang === 'hi' ? 'सभी' : 'All') : c}
              </button>
            ))}
          </div>

          <div className="mandi-list">
            {filteredMandi.map((m) => {
              const cls = m.change > 0 ? 'up' : m.change < 0 ? 'down' : 'flat';
              const sign = m.change > 0 ? '+' : m.change < 0 ? '-' : '';
              const isOpen = expandedMandi === m.id;
              return (
                <div key={m.id} style={{ borderBottom: '1px solid #EAECEF' }}>
                  <button
                    onClick={() => setExpandedMandi(isOpen ? null : m.id)}
                    className="mandi-row flat-btn"
                    style={{ width: '100%', textAlign: 'left', borderBottom: 'none' }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="mandi-name">{m.commodity}</div>
                      <div className="mandi-meta">{m.market} · {m.date}</div>
                    </div>
                    <div className="mandi-price-wrap">
                      <div>
                        <span className="mandi-price">₹{Number(m.price).toLocaleString('en-IN')}</span>{' '}
                        <span className="mandi-unit">/{m.unit || 'Q'}</span>
                      </div>
                      <span className={`mandi-change ${cls}`}>
                        {sign}{Math.abs(m.change || 0).toFixed(2)}%
                      </span>
                    </div>
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 0 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: '#5F6368' }}>
                      <span>
                        {m.min ? `Min ₹${m.min} · Max ₹${m.max}` : `${m.state || 'राजस्थान'}`}
                        {' · '}
                        {mandiSource === 'data.gov.in' ? 'AGMARKNET Live' : (lang === 'hi' ? 'संदर्भ भाव' : 'Cached')}
                      </span>
                      <a href="https://www.enam.gov.in/web/dashboard/live_price" target="_blank" rel="noreferrer" style={{ color: '#137333', fontWeight: 600, textDecoration: 'none' }}>
                        e-NAM सत्यापन ›
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
            {filteredMandi.length === 0 && (
              <div style={{ padding: '24px 0', textAlign: 'center', fontSize: 13, color: '#5F6368' }}>
                {lang === 'hi' ? 'कोई मंडी भाव नहीं मिला।' : 'No matching mandi rates.'}
              </div>
            )}
          </div>

          {/* Divider + Recommended Inputs (exact mockup bottom section!) */}
          <div style={{ borderTop: '1px solid #EAECEF', marginTop: 14, paddingTop: 16 }}>
            <div className="section-head">
              <h2 className="section-title">{lang === 'hi' ? 'उपयोगी कृषि उत्पाद' : 'Recommended Inputs'}</h2>
              <button className="section-link" onClick={() => setTab('bazaar')}>
                {lang === 'hi' ? 'सभी देखें' : 'View All'}
              </button>
            </div>
            <div className="input-grid-2">
              {recommended.map((p) => {
                const qty = cart[p.id] || 0;
                return (
                  <div key={p.id} className="mini-prod-card">
                    <div className="mini-prod-top">
                      <div className="mini-prod-icon"><ProductIcon category={p.category} /></div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 600, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {p.name.split('(')[0].trim()}
                        </div>
                        <div style={{ fontSize: 11, color: '#5F6368' }}>{p.brand}</div>
                      </div>
                    </div>
                    <div className="row-between">
                      <span style={{ fontSize: 14, fontWeight: 700, color: '#137333' }}>₹{p.price}</span>
                      <button
                        onClick={() => addToCart(p)}
                        className={`add-outline-btn ${qty > 0 ? 'added' : ''}`}
                      >
                        {qty > 0 ? `${qty} +` : (lang === 'hi' ? 'जोड़ें' : 'Add')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <a
            href="https://www.enam.gov.in/web/dashboard/live_price"
            target="_blank"
            rel="noreferrer"
            className="btn-soft flat-btn"
            style={{ marginTop: 14, textDecoration: 'none' }}
          >
            {lang === 'hi' ? 'e-NAM आधिकारिक लाइव भाव जाँचें ›' : 'Verify live prices on e-NAM ›'}
          </a>
        </div>
      )}

      {/* ==================== TAB 2: BAZAAR ==================== */}
      {tab === 'bazaar' && (
        <div className="screen-in" style={{ paddingTop: 14 }}>
          <div className="chip-row" style={{ marginBottom: 8 }}>
            {STORE_CATS.map((c) => (
              <button key={c.id} onClick={() => setCat(c.id)} className={`chip ${cat === c.id ? 'active' : ''}`}>
                {lang === 'hi' ? c.hi : c.en}
              </button>
            ))}
          </div>

          <div>
            {filteredProducts.map((p) => {
              const qty = cart[p.id] || 0;
              return (
                <div key={p.id} className="product-card">
                  <div className="product-thumb">
                    <ProductIcon category={p.category} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, color: '#5F6368', fontWeight: 500 }}>
                      {p.categoryHi} · {p.dose}
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: '#111827', lineHeight: 1.3, margin: '2px 0' }}>
                      {p.name}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#5F6368' }}>{p.brand} · {p.sizes} {lang === 'hi' ? 'आकार' : 'sizes'}</div>
                    <div className="row-between" style={{ marginTop: 6 }}>
                      <div className="row" style={{ gap: 6 }}>
                        <span style={{ fontSize: 14.5, fontWeight: 700, color: '#111827' }}>₹{p.price}</span>
                        <span style={{ fontSize: 11.5, color: '#80868B', textDecoration: 'line-through' }}>₹{p.mrp}</span>
                        <span className="disc-pill">-{p.discount}%</span>
                      </div>
                      {qty === 0 ? (
                        <button onClick={() => addToCart(p)} className="add-outline-btn">
                          {lang === 'hi' ? 'जोड़ें' : 'Add'}
                        </button>
                      ) : (
                        <div className="row" style={{ border: '1px solid #137333', borderRadius: 6, overflow: 'hidden' }}>
                          <button onClick={() => decCart(p.id)} className="flat-btn" style={{ padding: '3px 9px', color: '#137333', fontWeight: 700 }}>−</button>
                          <span style={{ padding: '3px 6px', fontSize: 12, fontWeight: 700, color: '#111827' }}>{qty}</span>
                          <button onClick={() => addToCart(p)} className="flat-btn" style={{ padding: '3px 9px', color: '#137333', fontWeight: 700 }}>+</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: DEALERS ==================== */}
      {tab === 'dealers' && (
        <div className="screen-in" style={{ paddingTop: 10 }}>
          {filteredDealers.map((d) => (
            <div key={d.id} style={{ padding: '14px 0', borderBottom: '1px solid #EAECEF' }}>
              <div className="row-between" style={{ alignItems: 'flex-start' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 600, color: '#111827' }}>{d.name}</div>
                  <div style={{ fontSize: 12, color: '#5F6368', marginTop: 2 }}>{d.type} · {d.distance}</div>
                  <div className="row" style={{ gap: 4, fontSize: 12, color: '#5F6368', marginTop: 4 }}>
                    <IconPin size={13} />
                    <span>{d.address}</span>
                  </div>
                </div>
                <a
                  href={`tel:${d.phone}`}
                  className="add-outline-btn"
                  style={{ textDecoration: 'none', flexShrink: 0 }}
                >
                  {lang === 'hi' ? 'कॉल' : 'Call'}
                </a>
              </div>
              <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                {(d.stock || []).map((s) => (
                  <span key={s} style={{ background: '#F3F4F6', color: '#374151', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 500 }}>
                    {s}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
