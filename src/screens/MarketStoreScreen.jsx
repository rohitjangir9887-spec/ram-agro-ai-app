import React, { useMemo, useState } from 'react';
import { Phone, ExternalLink, Heart, ArrowUpDown, MapPin, User } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { AppHeader, SearchBar, StatusBadge, EmptyState, BottomSheet } from '../components/ui/UiKit';
import { FertilizerBagIcon, LeafDiseaseIcon, WheatIcon } from '../components/AgriIcons';

const CATS = [
  { id: 'all', hi: 'सभी', en: 'All' },
  { id: 'insecticide', hi: 'कीटनाशक', en: 'Insecticide' },
  { id: 'fertilizer', hi: 'उर्वरक', en: 'Fertilizer' },
  { id: 'seeds', hi: 'बीज', en: 'Seeds' },
  { id: 'organic', hi: 'जैविक', en: 'Organic' },
];

export default function MarketStoreScreen({
  lang,
  initialTab = 'mandi',
  mandiItems = [],
  mandiSource,
  products = [],
  dealers = [],
  cart = {},
  onAddToCart,
  onDecCart,
  onOpenProfile,
}) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [sortAsc, setSortAsc] = useState(null);
  const [cat, setCat] = useState('all');
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ram_agro_favs') || '[]'); } catch { return []; }
  });
  const [detailProduct, setDetailProduct] = useState(null);

  const toggleFav = (key) => {
    setFavorites((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      localStorage.setItem('ram_agro_favs', JSON.stringify(next));
      return next;
    });
  };

  const cities = useMemo(() => ['all', ...Array.from(new Set(mandiItems.map((m) => m.market)))], [mandiItems]);

  const filteredMandi = useMemo(() => {
    let list = mandiItems.filter((m) => {
      const okC = city === 'all' || m.market === city;
      const okQ = !query.trim() || `${m.commodity} ${m.commodityEn || ''} ${m.market}`.toLowerCase().includes(query.toLowerCase());
      return okC && okQ;
    });
    if (sortAsc === true) list = [...list].sort((a, b) => a.price - b.price);
    if (sortAsc === false) list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [mandiItems, city, query, sortAsc]);

  const filteredProducts = useMemo(
    () =>
      products.filter((p) => {
        const okCat = cat === 'all' || p.category === cat;
        const okQ = !query.trim() || `${p.name} ${p.brand} ${p.categoryHi}`.toLowerCase().includes(query.toLowerCase());
        return okCat && okQ;
      }),
    [products, cat, query]
  );

  const filteredDealers = useMemo(
    () =>
      dealers.filter((d) => !query.trim() || `${d.name} ${d.address} ${d.type}`.toLowerCase().includes(query.toLowerCase())),
    [dealers, query]
  );

  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  return (
    <div className="stack-sm screen-in" style={{ paddingBottom: cartCount > 0 ? 78 : 12 }}>
      <AppHeader
        title={t('बाज़ार व मंडी', 'Market & Store')}
        right={
          <button onClick={onOpenProfile} className="btn-reset ra-icon-btn" aria-label="Profile">
            <User size={20} />
          </button>
        }
      />

      <SearchBar
        value={query}
        onChange={setQuery}
        placeholder={t('फ़सल, मंडी, बीज या खाद खोजें...', 'Search crops, mandi, seeds...')}
      />

      <div className="ra-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'mandi'} onClick={() => setTab('mandi')} className={`ra-tab ${tab === 'mandi' ? 'active' : ''}`}>
          {t('मंडी भाव', 'Mandi Rates')}
        </button>
        <button role="tab" aria-selected={tab === 'bazaar'} onClick={() => setTab('bazaar')} className={`ra-tab ${tab === 'bazaar' ? 'active' : ''}`}>
          {t('बाज़ार', 'Bazaar')}
        </button>
        <button role="tab" aria-selected={tab === 'dealers'} onClick={() => setTab('dealers')} className={`ra-tab ${tab === 'dealers' ? 'active' : ''}`}>
          {t('डीलर', 'Dealers')}
        </button>
      </div>

      {/* MANDI TAB */}
      {tab === 'mandi' && (
        <div className="stack-sm">
          <div className="row-between">
            <StatusBadge tone={mandiSource === 'data.gov.in' ? 'success' : 'warning'}>
              {mandiSource === 'data.gov.in' ? t('लाइव AGMARKNET', 'Live AGMARKNET') : t('संदर्भ कैश भाव', 'Cached Reference')}
            </StatusBadge>
            <button onClick={() => setSortAsc((s) => (s === null ? false : s === false ? true : null))} className="btn-reset ra-section-link" style={{ fontSize: 12 }}>
              <ArrowUpDown size={14} /> {sortAsc === false ? t('उच्च→निम्न', 'High→Low') : sortAsc === true ? t('निम्न→उच्च', 'Low→High') : t('क्रम', 'Sort')}
            </button>
          </div>

          <div className="ra-chips">
            {cities.map((c) => (
              <button key={c} onClick={() => setCity(c)} className={`btn-reset ra-chip ${city === c ? 'active' : ''}`}>
                {c === 'all' ? t('सभी', 'All') : c}
              </button>
            ))}
          </div>

          {filteredMandi.length > 0 && (() => {
            const chartData = filteredMandi.slice(0, 6).map((item) => ({
              name: item.commodity.split(' ')[0].slice(0, 8),
              price: item.price,
            }));
            return (
              <div className="ra-card stack-xs" style={{ padding: 12 }}>
                <div className="row-between">
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>{t('भाव तुलना (₹/क्विंटल)', 'Price Comparison (₹/Q)')}</span>
                  <span className="ra-meta">{t('शीर्ष फ़सलें', 'Top crops')}</span>
                </div>
                <div style={{ width: '100%', height: 150 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v) => [`₹${v}/Q`, t('भाव', 'Price')]} />
                      <Bar dataKey="price" fill="#176B45" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })()}

          {filteredMandi.length === 0 ? (
            <EmptyState
              title={mandiItems.length === 0 ? t('लाइव मंडी भाव अभी उपलब्ध नहीं', 'Live mandi rates unavailable') : t('कोई भाव नहीं मिला', 'No matching mandi rates')}
              desc={mandiItems.length === 0 ? t('लाइव डेटा के लिए सर्वर पर AGMARKNET API कुंजी सेट करें या आधिकारिक e-NAM पोर्टल देखें।', 'Configure AGMARKNET API key on server or check official e-NAM portal.') : t('खोज शब्द बदलकर दोबारा प्रयास करें।', 'Try a different crop or mandi filter.')}
              actionLabel={t('e-NAM लाइव भाव देखें', 'Open e-NAM Live Prices')}
              onAction={() => window.open('https://www.enam.gov.in/web/dashboard/live_price', '_blank', 'noopener,noreferrer')}
            />
          ) : (
            <div className="ra-card" style={{ padding: '2px 14px' }}>
              {filteredMandi.map((m) => {
                const favKey = `m:${m.id}`;
                const isFav = favorites.includes(favKey);
                const hasChange = typeof m.change === 'number' && Number.isFinite(m.change);
                const tone = hasChange ? (m.change > 0 ? 'ra-price-up' : m.change < 0 ? 'ra-price-down' : 'ra-price-flat') : '';
                const sign = hasChange ? (m.change > 0 ? '+' : m.change < 0 ? '-' : '') : '';
                return (
                  <div key={m.id} className="ra-row-item">
                    <div className="row" style={{ gap: 8, minWidth: 0 }}>
                      <button onClick={() => toggleFav(favKey)} className="btn-reset" aria-label="Favorite" style={{ color: isFav ? '#B06000' : 'var(--text-muted)', display: 'flex' }}>
                        <Heart size={15} fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                      <div style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--green-tint)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <WheatIcon size={15} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>{m.commodity}</div>
                        <div className="ra-meta">{m.market}{m.date ? ` · ${m.date}` : ''}</div>
                      </div>
                    </div>
                    <div className="row" style={{ gap: 8, flexShrink: 0 }}>
                      <div className="tabular" style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: 14.5, fontWeight: 700 }}>₹{Number(m.price).toLocaleString('en-IN')}</span>
                        <span className="ra-meta">/{m.unit || 'Q'}</span>
                      </div>
                      {hasChange && (
                        <span className={`ra-badge ${tone}`} style={{ minWidth: 58, justifyContent: 'center' }}>
                          {sign}{Math.abs(m.change).toFixed(2)}%
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <a href="https://www.enam.gov.in/web/dashboard/live_price" target="_blank" rel="noreferrer" className="ra-btn soft">
            <span>{t('आधिकारिक e-NAM लाइव भाव देखें', 'Verify on Official e-NAM')}</span>
            <ExternalLink size={14} />
          </a>
        </div>
      )}

      {/* BAZAAR TAB */}
      {tab === 'bazaar' && (
        <div className="stack-sm">
          <div className="ra-chips">
            {CATS.map((c) => (
              <button key={c.id} onClick={() => setCat(c.id)} className={`btn-reset ra-chip ${cat === c.id ? 'active' : ''}`}>
                {t(c.hi, c.en)}
              </button>
            ))}
          </div>

          <div className="ra-meta">
            {t('नोट: कीमतें संदर्भ मात्र हैं — अंतिम दाम और उपलब्धता डीलर से पुष्टि करें।', 'Reference prices only — confirm final rate with dealer.')}
          </div>

          <div className="stack-xs">
            {filteredProducts.map((p) => {
              const qty = cart[p.id] || 0;
              return (
                <div key={p.id} className="ra-card row" style={{ gap: 12, padding: 12 }}>
                  <div
                    onClick={() => setDetailProduct(p)}
                    style={{ width: 52, height: 52, borderRadius: 12, background: 'var(--surface-2)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, cursor: 'pointer' }}
                  >
                    {p.category === 'seeds' ? <WheatIcon size={22} /> : p.category === 'organic' ? <LeafDiseaseIcon size={22} /> : <FertilizerBagIcon size={22} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }} onClick={() => setDetailProduct(p)}>
                    <div className="ra-meta">{p.categoryHi} · {p.brand}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.3 }}>{p.name}</div>
                    <div className="row" style={{ gap: 6, marginTop: 4 }}>
                      <span className="tabular" style={{ fontSize: 14.5, fontWeight: 700 }}>₹{p.price}</span>
                      <span className="ra-meta" style={{ textDecoration: 'line-through' }}>₹{p.mrp}</span>
                    </div>
                  </div>
                  {qty === 0 ? (
                    <button onClick={() => onAddToCart?.(p)} className="btn-reset ra-chip active" style={{ borderRadius: 10 }}>
                      {t('जोड़ें', 'Add')}
                    </button>
                  ) : (
                    <div className="row" style={{ gap: 0, border: '1px solid var(--primary)', borderRadius: 10, overflow: 'hidden' }}>
                      <button onClick={() => onDecCart?.(p.id)} className="btn-reset" style={{ padding: '5px 9px', color: 'var(--primary)', fontWeight: 700 }}>−</button>
                      <span className="tabular" style={{ padding: '5px 5px', fontSize: 12.5, fontWeight: 700 }}>{qty}</span>
                      <button onClick={() => onAddToCart?.(p)} className="btn-reset" style={{ padding: '5px 9px', color: 'var(--primary)', fontWeight: 700 }}>+</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DEALERS TAB */}
      {tab === 'dealers' && (
        <div className="stack-xs">
          {filteredDealers.map((d) => (
            <div key={d.id} className="ra-card stack-xs">
              <div className="row-between" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div className="ra-card-title">{d.name}</div>
                  <div className="ra-meta">{d.type} · {d.distance}</div>
                </div>
                <a href={`tel:${d.phone}`} className="ra-chip active" style={{ textDecoration: 'none' }}>
                  <Phone size={13} /> {t('कॉल', 'Call')}
                </a>
              </div>
              <div className="row ra-meta" style={{ gap: 4 }}><MapPin size={13} /> {d.address}</div>
              <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                {(d.stock || []).map((s) => <StatusBadge key={s} tone="neutral">{s}</StatusBadge>)}
              </div>
            </div>
          ))}
        </div>
      )}

      <BottomSheet open={!!detailProduct} onClose={() => setDetailProduct(null)} title={detailProduct?.brand || ''}>
        {detailProduct && (
          <div className="stack-sm">
            <div style={{ fontSize: 16, fontWeight: 700 }}>{detailProduct.name}</div>
            <div className="ra-meta">{detailProduct.categoryHi} · {detailProduct.dose} · {detailProduct.sizes} {t('आकार', 'sizes')}</div>
            <div className="row" style={{ gap: 8 }}>
              <span className="tabular" style={{ fontSize: 20, fontWeight: 700, color: 'var(--primary)' }}>₹{detailProduct.price}</span>
              <span className="ra-meta" style={{ textDecoration: 'line-through' }}>MRP ₹{detailProduct.mrp}</span>
            </div>
            <div className="ra-meta">{t('संदर्भ जानकारी — अंतिम मूल्य व प्रमाणित लेबल डीलर से जांचें।', 'Reference listing — verify label & final rate with dealer.')}</div>
            <button onClick={() => { onAddToCart?.(detailProduct); setDetailProduct(null); }} className="btn-reset ra-btn primary">
              {t('पूछताछ सूची में जोड़ें', 'Add to Enquiry List')}
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
