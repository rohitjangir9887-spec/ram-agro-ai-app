import React, { useState } from 'react';
import { Plus, Trash2, MapPin, Calculator } from 'lucide-react';
import { AppHeader, ConfirmDialog, EmptyState, PrimaryButton, StatusBadge } from '../components/ui/UiKit';
import { FarmBoundaryIcon, WheatIcon } from '../components/AgriIcons';
import { db } from '../db/offlineDb';

export default function MyFarmsScreen({ lang, farms, setFarms, onBack, onOpenMapMeasure, onOpenCalc, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [crop, setCrop] = useState('गेहूँ');
  const [bigha, setBigha] = useState('2');
  const [sowingDate, setSowingDate] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const addFarm = async () => {
    const cleanName = name.trim() || `${t('मेरा खेत', 'My Farm')} ${farms.length + 1}`;
    const b = Math.max(0.1, Number(bigha || 1));
    const entry = {
      name: cleanName,
      crop,
      areaBigha: b,
      areaAcre: Number((b * 0.625).toFixed(2)),
      areaHectare: Number((b * 0.253).toFixed(2)),
      sowingDate,
      createdAt: new Date().toISOString(),
    };
    const id = await db.farms.add(entry).catch(() => Date.now());
    setFarms((prev) => [{ ...entry, id }, ...prev]);
    setName(''); setShowAdd(false);
    onShowToast(t('खेत सेव हो गया', 'Farm saved offline'));
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    await db.farms.delete(deleteId).catch(() => {});
    setFarms((prev) => prev.filter((f) => f.id !== deleteId));
    setDeleteId(null);
    onShowToast(t('खेत हटाया गया', 'Farm deleted'));
  };

  return (
    <div className="stack screen-in">
      <AppHeader
        title={t('मेरा खेत व फसलें', 'My Farms & Crops')}
        onBack={onBack}
        right={
          <button onClick={() => setShowAdd((v) => !v)} className="btn-reset ra-icon-btn" aria-label="Add farm">
            <Plus size={21} />
          </button>
        }
      />

      {showAdd && (
        <section className="ra-card sage stack-sm">
          <div className="ra-card-title">{t('नया खेत जोड़ें', 'Add New Farm')}</div>
          <input className="ra-input" placeholder={t('खेत का नाम (जैसे पूर्वी खेत)', 'Farm name')} value={name} onChange={(e) => setName(e.target.value)} />
          <div className="grid-2">
            <div>
              <label className="ra-label">{t('फ़सल', 'Crop')}</label>
              <select className="ra-select" value={crop} onChange={(e) => setCrop(e.target.value)}>
                <option>गेहूँ</option><option>सरसों</option><option>टमाटर</option><option>प्याज़</option><option>धान</option><option>बाजरा</option><option>चना</option><option>कपास</option>
              </select>
            </div>
            <div>
              <label className="ra-label">{t('क्षेत्रफल (बीघा)', 'Area (Bigha)')}</label>
              <input className="ra-input" type="number" step="0.5" min="0.1" value={bigha} onChange={(e) => setBigha(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="ra-label">{t('बुवाई की तारीख (वैकल्पिक)', 'Sowing Date (Optional)')}</label>
            <input className="ra-input" type="date" value={sowingDate} onChange={(e) => setSowingDate(e.target.value)} />
          </div>
          <PrimaryButton onClick={addFarm}>{t('खेत सेव करें', 'Save Farm')}</PrimaryButton>
        </section>
      )}

      <div className="grid-2">
        <PrimaryButton variant="outline" compact onClick={onOpenMapMeasure}><MapPin size={16} /> {t('GPS से मापें', 'GPS Measure')}</PrimaryButton>
        <PrimaryButton variant="soft" compact onClick={() => setShowAdd(true)}><Plus size={16} /> {t('हाथ से जोड़ें', 'Add Manually')}</PrimaryButton>
      </div>

      {farms.length === 0 ? (
        <EmptyState
          icon={<FarmBoundaryIcon size={26} />}
          title={t('अभी कोई खेत नहीं जुड़ा', 'No farms added yet')}
          desc={t('खेत की सीमा मापें या फसल व बुवाई तारीख जोड़ें।', 'Measure a boundary or add your crop and sowing date.')}
          actionLabel={t('पहला खेत जोड़ें', 'Add First Farm')}
          onAction={() => setShowAdd(true)}
        />
      ) : (
        <div className="stack-sm">
          {farms.map((f) => {
            const days = f.sowingDate ? Math.max(0, Math.floor((Date.now() - new Date(f.sowingDate).getTime()) / 86400000)) : null;
            return (
              <div key={f.id} className="ra-card stack-sm">
                <div className="row-between">
                  <div>
                    <div className="ra-card-title">{f.name}</div>
                    <div className="ra-meta tabular">{f.areaBigha} {t('बीघा', 'Bigha')} · {f.areaAcre} {t('एकड़', 'Acre')}</div>
                  </div>
                  <button onClick={() => setDeleteId(f.id)} className="btn-reset ra-icon-btn" style={{ color: 'var(--error)' }} aria-label="Delete">
                    <Trash2 size={17} />
                  </button>
                </div>
                <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <StatusBadge tone="success"><WheatIcon size={12} /> {f.crop}</StatusBadge>
                  {days != null && <StatusBadge tone="warning">{days} {t('दिन की फसल', 'days old')}</StatusBadge>}
                  {f.plotCode && <StatusBadge tone="neutral">{f.plotCode}</StatusBadge>}
                </div>
                <PrimaryButton variant="outline" compact onClick={() => onOpenCalc(f.areaBigha)}>
                  <Calculator size={15} /> {t('खाद गणना खोलें', 'Open Fertilizer Calc')}
                </PrimaryButton>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={deleteId != null}
        title={t('खेत हटाएँ?', 'Delete farm?')}
        message={t('क्या आप वाकई इस खेत को अपनी ऑफ़लाइन सूची से हटाना चाहते हैं?', 'Remove this farm from your offline list?')}
        confirmLabel={t('हटाएँ', 'Delete')}
        cancelLabel={t('रद्द करें', 'Cancel')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
