import React, { useEffect, useState } from 'react';
import { Plus, Trash2, MapPin, Calculator, BookOpen } from 'lucide-react';
import { AppHeader, ConfirmDialog, EmptyState, PrimaryButton, StatusBadge } from '../components/ui/UiKit';
import { FarmBoundaryIcon, WheatIcon } from '../components/AgriIcons';
import { db } from '../db/offlineDb';

export default function MyFarmsScreen({ lang, farms, setFarms, onBack, onOpenMapMeasure, onOpenCalc, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [tab, setTab] = useState('farms');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [crop, setCrop] = useState('गेहूँ');
  const [bigha, setBigha] = useState('2');
  const [sowingDate, setSowingDate] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  // Farm Diary state (Dexie v3 `db.diary`)
  const [diary, setDiary] = useState([]);
  const [activity, setActivity] = useState('सिंचाई (Irrigation)');
  const [diaryNote, setDiaryNote] = useState('');

  // Harvest & Irrigation reminder state
  const [harvests, setHarvests] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ram_agro_harvests') || '[]'); } catch { return []; }
  });
  const [harvestQty, setHarvestQty] = useState('');
  const [harvestNote, setHarvestNote] = useState('');
  const [irrigationRemind, setIrrigationRemind] = useState(() => localStorage.getItem('ram_agro_irrig_remind') === '1');

  useEffect(() => {
    db.diary.orderBy('id').reverse().toArray().then(setDiary).catch(() => {});
  }, []);

  const toggleIrrigationRemind = () => {
    const next = !irrigationRemind;
    setIrrigationRemind(next);
    localStorage.setItem('ram_agro_irrig_remind', next ? '1' : '0');
    onShowToast(next ? t('सिंचाई रिमाइंडर चालू', 'Irrigation reminder enabled') : t('सिंचाई रिमाइंडर बंद', 'Irrigation reminder off'));
  };

  const addHarvest = () => {
    if (!harvestQty.trim()) return;
    const entry = {
      id: Date.now(),
      crop: farms[0]?.crop || crop,
      qty: harvestQty.trim(),
      note: harvestNote.trim(),
      date: new Date().toISOString().slice(0, 10),
    };
    const next = [entry, ...harvests];
    setHarvests(next);
    localStorage.setItem('ram_agro_harvests', JSON.stringify(next));
    setHarvestQty('');
    setHarvestNote('');
    onShowToast(t('कटाई रिकॉर्ड सेव हुआ', 'Harvest record saved'));
  };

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

  const addDiaryEntry = async () => {
    const entry = {
      farmId: farms[0]?.id || 0,
      crop: farms[0]?.crop || crop,
      activity,
      note: diaryNote.trim() || activity,
      date: new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
    };
    const id = await db.diary.add(entry).catch(() => Date.now());
    setDiary((prev) => [{ ...entry, id }, ...prev]);
    setDiaryNote('');
    onShowToast(t('डायरी में दर्ज हो गया', 'Diary entry saved'));
  };

  const deleteDiaryEntry = async (id) => {
    await db.diary.delete(id).catch(() => {});
    setDiary((prev) => prev.filter((d) => d.id !== id));
  };

  return (
    <div className="stack-sm screen-in">
      <AppHeader
        title={t('मेरा खेत व डायरी', 'My Farms & Diary')}
        onBack={onBack}
        right={
          tab === 'farms' && (
            <button onClick={() => setShowAdd((v) => !v)} className="btn-reset ra-icon-btn" aria-label="Add farm">
              <Plus size={21} />
            </button>
          )
        }
      />

      <div className="ra-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'farms'} onClick={() => setTab('farms')} className={`ra-tab ${tab === 'farms' ? 'active' : ''}`}>
          {t('खेत', 'Farms')} ({farms.length})
        </button>
        <button role="tab" aria-selected={tab === 'calendar'} onClick={() => setTab('calendar')} className={`ra-tab ${tab === 'calendar' ? 'active' : ''}`}>
          {t('कैलेंडर', 'Calendar')}
        </button>
        <button role="tab" aria-selected={tab === 'harvest'} onClick={() => setTab('harvest')} className={`ra-tab ${tab === 'harvest' ? 'active' : ''}`}>
          {t('कटाई', 'Harvest')}
        </button>
        <button role="tab" aria-selected={tab === 'diary'} onClick={() => setTab('diary')} className={`ra-tab ${tab === 'diary' ? 'active' : ''}`}>
          {t('डायरी', 'Diary')}
        </button>
      </div>

      {tab === 'farms' && (
        <>
          {showAdd && (
            <section className="ra-card mint stack-sm">
              <div className="ra-card-title">{t('नया खेत जोड़ें', 'Add New Farm')}</div>
              <input className="ra-input" placeholder={t('खेत का नाम (जैसे पूर्वी खेत)', 'Farm name')} value={name} onChange={(e) => setName(e.target.value)} />
              <div className="grid-2">
                <div>
                  <label className="ra-label">{t('फ़सल', 'Crop')}</label>
                  <select className="ra-select" value={crop} onChange={(e) => setCrop(e.target.value)}>
                    {['गेहूँ', 'सरसों', 'टमाटर', 'प्याज़', 'बाजरा', 'चना', 'धान', 'कपास'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="ra-label">{t('रकबा (बीघा)', 'Area (Bigha)')}</label>
                  <input type="number" step="0.25" min="0.1" className="ra-input" value={bigha} onChange={(e) => setBigha(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="ra-label">{t('बुवाई तिथि (वैकल्पिक)', 'Sowing Date (optional)')}</label>
                <input type="date" className="ra-input" value={sowingDate} onChange={(e) => setSowingDate(e.target.value)} />
              </div>
              <div className="grid-2">
                <PrimaryButton variant="outline" compact onClick={onOpenMapMeasure}>
                  <MapPin size={15} /> {t('GPS से मापें', 'Measure GPS')}
                </PrimaryButton>
                <PrimaryButton compact onClick={addFarm}>{t('सेव करें', 'Save Farm')}</PrimaryButton>
              </div>
            </section>
          )}

          {farms.length === 0 ? (
            <EmptyState
              icon={<FarmBoundaryIcon size={26} />}
              title={t('अभी कोई खेत सेव नहीं है', 'No farms saved yet')}
              desc={t('नक्शे से GPS माप कर या ऊपर + से अपना खेत जोड़ें।', 'Measure via GPS map or tap + above to add a farm.')}
              actionLabel={t('GPS मैप से मापें', 'Measure on Map')}
              onAction={onOpenMapMeasure}
            />
          ) : (
            <div className="stack-sm">
              {farms.map((f) => {
                const days = f.sowingDate ? Math.max(0, Math.floor((Date.now() - new Date(f.sowingDate).getTime()) / 86400000)) : null;
                return (
                  <div key={f.id} className="ra-card stack-xs">
                    <div className="row-between">
                      <div className="row" style={{ gap: 8 }}>
                        <div style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--sage-card)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <WheatIcon size={18} />
                        </div>
                        <div>
                          <div className="ra-card-title">{f.name}</div>
                          <div className="ra-meta">{f.crop} · {f.areaBigha} {t('बीघा', 'Bigha')} ({f.areaAcre} {t('एकड़', 'ac')})</div>
                        </div>
                      </div>
                      <button onClick={() => setDeleteId(f.id)} className="btn-reset ra-icon-btn" style={{ color: 'var(--error)' }} aria-label="Delete">
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="row-between" style={{ paddingTop: 6, borderTop: '1px solid var(--divider)' }}>
                      {days != null ? (
                        <StatusBadge tone="success">{t(`बुवाई से ${days} दिन`, `Day ${days}`)}</StatusBadge>
                      ) : (
                        <span className="ra-meta">{f.source === 'gps' ? t('GPS अनुमान', 'GPS Estimate') : t('मैनुअल दर्ज', 'Manual')}</span>
                      )}
                      <button onClick={() => onOpenCalc(f.areaBigha)} className="btn-reset ra-section-link" style={{ fontSize: 12.5 }}>
                        <Calculator size={14} /> {t('खाद गणना', 'Fertilizer Calc')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'calendar' && (
        <div className="stack-sm">
          <section className="ra-card mint row-between" style={{ padding: 14 }}>
            <div>
              <div className="ra-card-title">{t('सिंचाई रिमाइंडर', 'Irrigation Reminder')}</div>
              <div className="ra-meta">{t('मिट्टी नमी व बुवाई दिवस अनुसार', 'Based on sowing day & soil moisture')}</div>
            </div>
            <button onClick={toggleIrrigationRemind} className={`btn-reset ra-chip ${irrigationRemind ? 'active' : ''}`}>
              {irrigationRemind ? t('चालू', 'ON') : t('बंद', 'OFF')}
            </button>
          </section>
          <section className="ra-card stack-xs">
            <div className="ra-card-title">{t('फ़सल विकास कैलेंडर', 'Crop Growth Calendar')}</div>
            {[
              { stage: t('बुवाई व अंकुरण (0-15 दिन)', 'Sowing & Germination (0-15d)'), tip: t('बीजामृत उपचार व हल्की नमी रखें।', 'Use Beejamrit treatment & light moisture.') },
              { stage: t('वानस्पतिक वृद्धि (16-45 दिन)', 'Vegetative Stage (16-45d)'), tip: t('जीवामृत या संतुलित नाइट्रोजन व पहली सिंचाई (CRI ~21 दिन)।', 'Apply Jeevamrit / balanced N & first irrigation (~21d).') },
              { stage: t('फूल व बाली बनना (46-85 दिन)', 'Flowering & Heading (46-85d)'), tip: t('कीट-रोग निगरानी व नीमास्त्र/पोटाश आवश्यकता अनुसार।', 'Pest monitoring; Neemastra / potash as needed.') },
              { stage: t('पकना व कटाई (86-120+ दिन)', 'Maturity & Harvest (86-120+d)'), tip: t('कटाई से 10 दिन पहले सिंचाई बंद करें।', 'Stop irrigation 10 days before harvest.') },
            ].map((s, idx) => (
              <div key={idx} style={{ padding: '8px 0', borderTop: idx ? '1px solid var(--divider)' : 'none' }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{s.stage}</div>
                <div className="ra-meta">{s.tip}</div>
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'harvest' && (
        <div className="stack-sm">
          <section className="ra-card mint stack-xs">
            <div className="ra-card-title">{t('कटाई रिकॉर्ड जोड़ें', 'Log Harvest Record')}</div>
            <input className="ra-input" placeholder={t('उपज मात्रा (जैसे 18 क्विंटल)', 'Yield quantity (e.g. 18 Quintal)')} value={harvestQty} onChange={(e) => setHarvestQty(e.target.value)} />
            <input className="ra-input" placeholder={t('मंडी/नोट्स (वैकल्पिक)', 'Mandi / notes (optional)')} value={harvestNote} onChange={(e) => setHarvestNote(e.target.value)} />
            <PrimaryButton compact onClick={addHarvest}>{t('कटाई सेव करें', 'Save Harvest')}</PrimaryButton>
          </section>
          {harvests.length === 0 ? (
            <EmptyState title={t('कोई कटाई रिकॉर्ड नहीं', 'No harvest records yet')} />
          ) : (
            <div className="stack-xs">
              {harvests.map((h) => (
                <div key={h.id} className="ra-card row-between" style={{ padding: 12 }}>
                  <div>
                    <div className="ra-card-title" style={{ fontSize: 14 }}>{h.crop} · {h.qty}</div>
                    {h.note && <div className="ra-card-sub">{h.note}</div>}
                    <div className="ra-meta">{h.date}</div>
                  </div>
                  <StatusBadge tone="success">{t('कटाई', 'Harvested')}</StatusBadge>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'diary' && (
        <div className="stack-sm">
          <section className="ra-card mint stack-xs">
            <div className="row" style={{ gap: 6 }}>
              <BookOpen size={16} color="var(--primary)" />
              <span className="ra-card-title">{t('खेत कार्य दर्ज करें', 'Log Farm Activity')}</span>
            </div>
            <select className="ra-select" value={activity} onChange={(e) => setActivity(e.target.value)}>
              <option>सिंचाई (Irrigation)</option>
              <option>खाद / जीवामृत (Fertilizer)</option>
              <option>कीट / रोग स्प्रे (Spray)</option>
              <option>निराई-गुड़ाई (Weeding)</option>
              <option>कटाई (Harvest)</option>
            </select>
            <input
              className="ra-input"
              placeholder={t('विवरण लिखें (जैसे 20 kg यूरिया / 2 घंटे सिंचाई)...', 'Add notes...')}
              value={diaryNote}
              onChange={(e) => setDiaryNote(e.target.value)}
            />
            <PrimaryButton compact onClick={addDiaryEntry}>{t('डायरी में जोड़ें', 'Save Entry')}</PrimaryButton>
          </section>

          {diary.length === 0 ? (
            <EmptyState icon={<BookOpen size={24} />} title={t('डायरी खाली है', 'No diary entries yet')} />
          ) : (
            <div className="stack-xs">
              {diary.map((d) => (
                <div key={d.id} className="ra-card row-between" style={{ padding: 12 }}>
                  <div>
                    <div className="ra-card-title" style={{ fontSize: 14 }}>{d.activity}</div>
                    <div className="ra-card-sub">{d.note}</div>
                    <div className="ra-meta">{d.date} · {d.crop}</div>
                  </div>
                  <button onClick={() => deleteDiaryEntry(d.id)} className="btn-reset ra-icon-btn" style={{ color: 'var(--error)' }} aria-label="Delete diary">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        title={t('खेत हटाएँ?', 'Delete farm?')}
        message={t('यह सहेजा गया खेत आपके फ़ोन से हट जाएगा।', 'This saved farm will be removed from your device.')}
        confirmLabel={t('हटाएँ', 'Delete')}
        cancelLabel={t('रद्द करें', 'Cancel')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
