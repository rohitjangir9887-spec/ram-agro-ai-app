import React, { useMemo, useState } from 'react';
import { ExternalLink, PlayCircle, Calculator, Sprout, CheckCircle2, Clock, ShieldAlert, Bookmark } from 'lucide-react';
import { AppHeader, BottomSheet, SearchBar, StatusBadge } from '../components/ui/UiKit';
import { NATURAL_FARMING_PRODUCTS } from '../data/naturalFarmingData';

const CATS = [
  { id: 'all', hi: 'सभी (18)', en: 'All (18)' },
  { id: 'seed', hi: 'बीज', en: 'Seed' },
  { id: 'soil', hi: 'मिट्टी व खाद', en: 'Soil' },
  { id: 'pest', hi: 'कीट', en: 'Pest' },
  { id: 'disease', hi: 'रोग', en: 'Disease' },
  { id: 'growth', hi: 'वृद्धि', en: 'Growth' },
];

export default function NaturalFarmingScreen({ lang, onBack, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [area, setArea] = useState('1');
  const [unit, setUnit] = useState('bigha');
  const [selected, setSelected] = useState(null);
  const [savedIds, setSavedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ram_agro_saved_nat') || '[]'); } catch { return []; }
  });

  const acreFactor = unit === 'acre' ? 1 : unit === 'hectare' ? 2.471 : 0.625;
  const effectiveAcres = Math.max(0.1, Number(area || 1)) * acreFactor;

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return NATURAL_FARMING_PRODUCTS.filter((p) => {
      if (cat !== 'all' && p.category !== cat) return false;
      if (!term) return true;
      return `${p.name} ${p.nameEn} ${p.purpose} ${p.cropsPestsDiseases || ''}`.toLowerCase().includes(term);
    });
  }, [cat, q]);

  const calcQty = (item) => {
    const qty = item.dosePerAcre * effectiveAcres;
    return `${qty >= 10 ? Math.round(qty) : qty.toFixed(1)} ${item.unit}`;
  };

  const toggleSave = (id) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('ram_agro_saved_nat', JSON.stringify(next));
      onShowToast?.(next.includes(id) ? t('उत्पाद सहेजा गया', 'Product saved') : t('सहेजे गए से हटाया', 'Removed from saved'));
      return next;
    });
  };

  return (
    <div className="stack-sm screen-in">
      <AppHeader
        title={t('प्राकृतिक खेती (18 उत्पाद)', 'Natural Farming (18)')}
        onBack={onBack}
        right={<StatusBadge tone="success">ICAR / NFSM</StatusBadge>}
      />

      {/* Quantity Calculator */}
      <section className="ra-card mint stack-xs">
        <div className="row" style={{ gap: 6 }}>
          <Calculator size={16} color="var(--primary)" />
          <span className="ra-card-title">{t('मात्रा कैलकुलेटर', 'Quantity Calculator')}</span>
        </div>
        <div className="grid-2">
          <div>
            <label className="ra-label">{t('खेत का आकार', 'Field Size')}</label>
            <input type="number" min="0.1" step="0.5" className="ra-input" value={area} onChange={(e) => setArea(e.target.value)} />
          </div>
          <div>
            <label className="ra-label">{t('इकाई', 'Unit')}</label>
            <select className="ra-select" value={unit} onChange={(e) => setUnit(e.target.value)}>
              <option value="bigha">{t('बीघा (राज.)', 'Bigha')}</option>
              <option value="acre">{t('एकड़', 'Acre')}</option>
              <option value="hectare">{t('हेक्टेयर', 'Hectare')}</option>
            </select>
          </div>
        </div>
      </section>

      <SearchBar value={q} onChange={setQ} placeholder={t('बीजामृत, जीवामृत, NSKE, फेरोमोन खोजें...', 'Search Beejamrit, NSKE, traps...')} />

      <div className="ra-chips">
        {CATS.map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)} className={`btn-reset ra-chip ${cat === c.id ? 'active' : ''}`}>
            {t(c.hi, c.en)}
          </button>
        ))}
      </div>

      <div className="stack-xs">
        {list.map((item, idx) => {
          const isSaved = savedIds.includes(item.id);
          return (
            <div key={item.id} className="ra-card row-between" style={{ gap: 10, padding: 12 }}>
              <button onClick={() => setSelected(item)} className="btn-reset row" style={{ gap: 10, minWidth: 0, flex: 1, textAlign: 'left' }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--green-tint)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 700, fontSize: 13 }}>
                  {idx + 1}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="ra-card-title truncate" style={{ fontSize: 14 }}>{lang === 'en' ? item.nameEn : item.name}</div>
                  <div className="ra-card-sub truncate">{lang === 'en' ? item.purposeEn : item.purpose}</div>
                  <div className="ra-meta" style={{ color: 'var(--primary)', fontWeight: 600, marginTop: 2 }}>
                    {calcQty(item)} · {item.prepDays}
                  </div>
                </div>
              </button>
              <button onClick={() => toggleSave(item.id)} className="btn-reset ra-icon-btn" style={{ color: isSaved ? 'var(--primary)' : 'var(--text-muted)' }} aria-label="Save product">
                <Bookmark size={17} fill={isSaved ? 'currentColor' : 'none'} />
              </button>
            </div>
          );
        })}
      </div>

      <BottomSheet open={!!selected} onClose={() => setSelected(null)} title={selected ? (lang === 'en' ? selected.nameEn : selected.name) : ''}>
        {selected && (
          <div className="stack-sm">
            <div className="ra-card mint stack-xs" style={{ padding: 12 }}>
              <div className="row-between">
                <span className="ra-meta">{t('आपके खेत की मात्रा', 'Field Quantity')}</span>
                <strong style={{ fontSize: 16, color: 'var(--primary)' }} className="tabular">{calcQty(selected)}</strong>
              </div>
              <div className="ra-meta">{t('प्रति एकड़:', 'Per Acre:')} {selected.dosePerAcre} {selected.unit}</div>
              <div className="ra-meta">{t('15L पंप मात्रा:', '15L Spray Pump:')} {selected.tankDose}</div>
              <div className="ra-meta">{t('तैयारी समय:', 'Prep Time:')} {selected.prepDays}</div>
            </div>

            <div className="ra-card sky stack-xs" style={{ padding: 11 }}>
              <div className="row" style={{ gap: 6, fontWeight: 600, fontSize: 13 }}><Sprout size={15} color="var(--info)" /> {t('उपयुक्त फसलें, कीट व रोग', 'Crops, Pests & Diseases')}</div>
              <div className="ra-card-sub">{selected.cropsPestsDiseases}</div>
            </div>

            <div>
              <div className="ra-card-title" style={{ marginBottom: 4 }}>{t('सामग्री व मात्रा (Ingredients)', 'Ingredients & Quantities')}</div>
              <ul style={{ paddingLeft: 18, fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6 }}>
                {selected.ingredients.map((ing, i) => <li key={i}>{ing}</li>)}
              </ul>
            </div>

            <div>
              <div className="ra-card-title" style={{ marginBottom: 4 }}>{t('बनाने की विधि', 'Step-by-Step Preparation')}</div>
              <div className="stack-xs">
                {selected.steps.map((st, i) => (
                  <div key={i} className="row" style={{ alignItems: 'flex-start', gap: 6, fontSize: 13, color: 'var(--text-2)' }}>
                    <CheckCircle2 size={15} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{st}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="ra-card stack-xs" style={{ padding: 11, background: 'var(--surface-2)' }}>
              <div className="row" style={{ gap: 6, fontSize: 12.5, fontWeight: 600 }}><Clock size={14} color="var(--primary)" /> {t('प्रयोग का समय', 'Application Timing')}</div>
              <div className="ra-meta">{selected.timing}</div>
              <div className="row" style={{ gap: 6, fontSize: 12.5, fontWeight: 600, marginTop: 4 }}><ShieldAlert size={14} color="var(--warning)" /> {t('भंडारण व सावधानियाँ', 'Storage & Precautions')}</div>
              <div className="ra-meta">{selected.storagePrecautions}</div>
            </div>

            <div className="grid-2" style={{ marginTop: 4 }}>
              <a href={selected.videoUrl} target="_blank" rel="noreferrer" className="btn-reset ra-btn outline compact" style={{ textDecoration: 'none' }}>
                <PlayCircle size={16} /> <span>{t('वीडियो गाइड', 'Video Guide')}</span>
              </a>
              <a href={selected.refUrl} target="_blank" rel="noreferrer" className="btn-reset ra-btn primary compact" style={{ textDecoration: 'none' }}>
                <ExternalLink size={15} /> <span>{selected.refLabel}</span>
              </a>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
