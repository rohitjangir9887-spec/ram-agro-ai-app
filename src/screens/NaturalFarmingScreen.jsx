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
  const [unit, setUnit] = useState('acre');
  const [selected, setSelected] = useState(null);
  const [rate,setRate]=useState('');

  const acreFactor = unit === 'acre' ? 1 : unit === 'hectare' ? 2.471 : 0.625;
  const effectiveAcres = Number(area) * acreFactor;

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return NATURAL_FARMING_PRODUCTS.filter((p) => {
      if (cat !== 'all' && p.category !== cat) return false;
      if (!term) return true;
      return `${p.name} ${p.nameEn} ${p.purpose} ${p.purposeEn}`.toLowerCase().includes(term);
    });
  }, [cat, q]);

  const calcQty = (item) => {
    const qty = Number(rate) * effectiveAcres;
    return rate&&Number(rate)>0&&Number.isFinite(qty)&&qty>0?qty.toFixed(2):'—';
  };

  return (
    <div className="stack-sm screen-in">
      <AppHeader
        title={t('प्राकृतिक खेती (18 उत्पाद)', 'Natural Farming (18)')}
        onBack={onBack}
        right={<StatusBadge tone="info">{t("सरकारी संदर्भ","Official references")}</StatusBadge>}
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
            onClick={() => {setSelected(item);setRate('')}}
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
                  {t('स्रोत एवं उपयोग देखें','View source and usage')}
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
              <label className="ra-label">{t('सत्यापित प्रति एकड़ मात्रा भरें','Enter verified rate per acre')}</label><input type="number" min="0" step="any" className="ra-input" value={rate} onChange={e=>setRate(e.target.value)}/><small>{t('बीज उपचार और ट्रैप की मात्रा अलग आधार पर हो सकती है।','Seed treatment and trap rates may use a different basis.')}</small>
            </div>

            <section className="ra-card stack-xs">
              {selected.nameEn.toLowerCase().includes('beejamrit') ? <><strong>{t('सामग्री व बीज उपचार','Ingredients and seed treatment')}</strong><p>{t('20 लीटर पानी, 5 किलो गोबर, 5 लीटर गोमूत्र, 50 ग्राम चूना और मुट्ठीभर जड़ क्षेत्र की मिट्टी। बीज पर लेप करें और बुवाई से पहले सुखाएँ। नाजुक बीज थोड़ी देर डुबोएँ। यह एक बैच की सामग्री है, प्रति एकड़ मात्रा नहीं।','20 L water, 5 kg cow dung, 5 L cow urine, 50 g lime and a handful of rhizosphere soil. Coat and dry seeds before sowing; dip delicate seeds briefly. This is a batch recipe, not a per-acre dose.')}</p></> : <p>{t('इस उत्पाद की व्यक्तिगत विधि और मात्रा का सत्यापन बाकी है। नीचे दी गई सरकारी सामग्री देखें।','Individual preparation and dosage verification is pending. Consult the official material below.')}</p>}
            </section>
            <a className="ra-btn outline" href="https://www.manage.gov.in/nf/studymaterials/KrishiSakhis/Inputs%20used%20in%20NF/Inputs%20used%20in%20NF-%20Hindi.pdf" target="_blank" rel="noreferrer">{t("MANAGE हिंदी प्रशिक्षण पुस्तिका","MANAGE Hindi manual")}</a><div className="grid-2" style={{ marginTop: 4 }}>
              <a
                href="https://www.manage.gov.in/NaturalFarming/VideoLinks.aspx"
                target="_blank"
                rel="noreferrer"
                className="btn-reset ra-btn outline compact"
                style={{ textDecoration: 'none' }}
              >
                <PlayCircle size={16} />
                <span>{t('सरकारी वीडियो संग्रह', 'Official video directory')}</span>
              </a>
              <a
                href="https://www.manage.gov.in/nf/pop/pop.asp"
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
