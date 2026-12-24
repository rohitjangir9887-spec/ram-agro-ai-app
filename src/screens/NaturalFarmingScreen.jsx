import React, { useMemo, useState } from 'react';
import { ExternalLink, PlayCircle, Calculator, Sprout, CheckCircle2 } from 'lucide-react';
import { AppHeader, BottomSheet, SearchBar, StatusBadge } from '../components/ui/UiKit';
import { NATURAL_FARMING_PRODUCTS } from '../data/naturalFarmingData';

const CATS = [
  { id: 'all', hi: 'सभी (18)', en: 'All (18)' },
  { id: 'soil', hi: 'मिट्टी व खाद', en: 'Soil & Manure' },
  { id: 'pest', hi: 'कीट नियंत्रण', en: 'Pest Control' },
  { id: 'disease', hi: 'रोग सुरक्षा', en: 'Disease Care' },
  { id: 'seed', hi: 'बीज उपचार', en: 'Seed' },
  { id: 'growth', hi: 'वृद्धि टॉनिक', en: 'Growth' },
];

export default function NaturalFarmingScreen({ lang, onBack }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [area, setArea] = useState('1');
  const [unit, setUnit] = useState('bigha');
  const [selected, setSelected] = useState(null);

  const acreFactor = unit === 'acre' ? 1 : unit === 'hectare' ? 2.471 : 0.625;
  const effectiveAcres = Math.max(0.1, Number(area || 1)) * acreFactor;

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return NATURAL_FARMING_PRODUCTS.filter((p) => {
      if (cat !== 'all' && p.category !== cat) return false;
      if (!term) return true;
      return `${p.name} ${p.nameEn} ${p.purpose} ${p.purposeEn}`.toLowerCase().includes(term);
    });
  }, [cat, q]);

  const calcQty = (item) => {
    const qty = item.dosePerAcre * effectiveAcres;
    return `${qty >= 10 ? Math.round(qty) : qty.toFixed(1)} ${item.unit}`;
  };

  return (
    <div className="stack-sm screen-in">
      <AppHeader
        title={t('प्राकृतिक खेती (18 उत्पाद)', 'Natural Farming (18)')}
        onBack={onBack}
        right={<StatusBadge tone="success">NFSM / ICAR</StatusBadge>}
      />

      {/* Dosage Calculator Bar */}
      <section className="ra-card mint stack-xs">
        <div className="row" style={{ gap: 6 }}>
          <Calculator size={16} color="var(--primary)" />
          <span className="ra-card-title">{t('मात्रा कैलकुलेटर', 'Dosage Calculator')}</span>
        </div>
        <div className="grid-2">
          <div>
            <label className="ra-label">{t('खेत का आकार', 'Field Size')}</label>
            <input
              type="number"
              min="0.1"
              step="0.5"
              className="ra-input"
              value={area}
              onChange={(e) => setArea(e.target.value)}
            />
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

      <SearchBar value={q} onChange={setQ} placeholder={t('जीवामृत, नीमास्त्र, पंचगव्य खोजें...', 'Search Jeevamrit, Neemastra...')} />

      <div className="ra-chips">
        {CATS.map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)} className={`btn-reset ra-chip ${cat === c.id ? 'active' : ''}`}>
            {t(c.hi, c.en)}
          </button>
        ))}
      </div>

      {/* 18 Formulations List */}
      <div className="stack-xs">
        {list.map((item, idx) => (
          <button
            key={item.id}
            onClick={() => setSelected(item)}
            className="btn-reset ra-card row-between"
            style={{ textAlign: 'left', gap: 10 }}
          >
            <div className="row" style={{ gap: 10, minWidth: 0, flex: 1 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: item.bg,
                  color: item.accent,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                {idx + 1}
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="ra-card-title truncate" style={{ fontSize: 14.5 }}>
                  {lang === 'en' ? item.nameEn : item.name}
                </div>
                <div className="ra-card-sub truncate">
                  {lang === 'en' ? item.purposeEn : item.purpose}
                </div>
                <div className="ra-meta" style={{ color: 'var(--primary)', fontWeight: 600, marginTop: 2 }}>
                  {t('आवश्यक मात्रा:', 'Est. Need:')} {calcQty(item)} · {t('तैयारी:', 'Prep:')} {item.prepDays}
                </div>
              </div>
            </div>
            <Sprout size={18} color="var(--primary)" />
          </button>
        ))}
      </div>

      {/* Detail Bottom Sheet */}
      <BottomSheet
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? (lang === 'en' ? selected.nameEn : selected.name) : ''}
      >
        {selected && (
          <div className="stack-sm">
            <div className="ra-card mint stack-xs" style={{ padding: 12 }}>
              <div className="row-between">
                <span className="ra-meta">{t('आपके खेत की मात्रा', 'For Your Field')}</span>
                <strong style={{ fontSize: 16, color: 'var(--primary)' }} className="tabular">{calcQty(selected)}</strong>
              </div>
              <div className="ra-meta">{t('टंकी / प्रयोग:', 'Usage:')} {selected.tankDose}</div>
              <div className="ra-meta">{t('तैयारी समय:', 'Preparation Time:')} {selected.prepDays}</div>
            </div>

            <div>
              <div className="ra-card-title" style={{ marginBottom: 6 }}>{t('सामग्री (Ingredients)', 'Ingredients')}</div>
              <ul style={{ paddingLeft: 18, fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6 }}>
                {selected.ingredients.map((ing, i) => <li key={i}>{ing}</li>)}
              </ul>
            </div>

            <div>
              <div className="ra-card-title" style={{ marginBottom: 6 }}>{t('बनाने की विधि (Steps)', 'Preparation Steps')}</div>
              <div className="stack-xs">
                {selected.steps.map((st, i) => (
                  <div key={i} className="row" style={{ alignItems: 'flex-start', gap: 6, fontSize: 13, color: 'var(--text-2)' }}>
                    <CheckCircle2 size={15} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{st}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid-2" style={{ marginTop: 4 }}>
              <a
                href={selected.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-reset ra-btn outline compact"
                style={{ textDecoration: 'none' }}
              >
                <PlayCircle size={16} />
                <span>{t('वीडियो गाइड', 'Video Guide')}</span>
              </a>
              <a
                href={selected.refUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-reset ra-btn primary compact"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={15} />
                <span>{t('आधिकारिक स्रोत', 'Official Ref')}</span>
              </a>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
