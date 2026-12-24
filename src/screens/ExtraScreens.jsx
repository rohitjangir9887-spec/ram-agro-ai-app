import React, { useState } from 'react';
import {
  Phone,
  MapPin,
  ExternalLink,
  Bookmark,
  Share2,
  Sun,
  Moon,
  Monitor,
  Globe,
  Info,
  ShieldCheck,
  Lock,
  Camera,
  Calculator,
  QrCode,
  TrendingUp,
  Store,
  Landmark,
  BookOpen,
  Sparkles,
  Sprout,
  Bell,
  FileText,
  Download,
  MessageSquare,
} from 'lucide-react';
import { AppHeader, AudioControls, ConfirmDialog, PrimaryButton, SearchBar, StatusBadge } from '../components/ui/UiKit';
import { FarmBoundaryIcon, WheatIcon } from '../components/AgriIcons';
import { postJson, speakHindi, stopSpeaking } from '../services/api';
import { db } from '../db/offlineDb';
import { useTheme } from '../context/ThemeContext';

export function DealersScreen({ lang, dealers, onBack }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [q, setQ] = useState('');
  const list = (dealers || []).filter((d) => !q.trim() || `${d.name} ${d.address} ${d.type}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="stack-sm screen-in">
      <AppHeader title={t('नज़दीकी विक्रेता व डीलर', 'Nearby Dealers')} onBack={onBack} />
      <SearchBar value={q} onChange={setQ} placeholder={t('डीलर या शहर खोजें...', 'Search dealer...')} />
      {list.map((d) => (
        <div key={d.id} className="ra-card stack-xs">
          <div className="row-between">
            <div><div className="ra-card-title">{d.name}</div><div className="ra-meta">{d.type} · {d.distance}</div></div>
            <a href={`tel:${d.phone}`} className="btn-reset ra-chip active" style={{ textDecoration: 'none' }}><Phone size={13} /> {t('कॉल', 'Call')}</a>
          </div>
          <div className="row ra-meta" style={{ gap: 4 }}><MapPin size={13} /> {d.address}</div>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {(d.stock || []).map((s) => <StatusBadge key={s} tone="neutral">{s}</StatusBadge>)}
          </div>
        </div>
      ))}
    </div>
  );
}

export function SchemesScreen({ lang, schemes, onBack, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [q, setQ] = useState('');
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ram_agro_saved_schemes') || '[]'); } catch { return []; }
  });
  const toggleSave = (id) => {
    setSaved((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('ram_agro_saved_schemes', JSON.stringify(next));
      onShowToast?.(next.includes(id) ? t('योजना सहेजी गई', 'Scheme saved') : t('सहेजे गए से हटाई गई', 'Removed'));
      return next;
    });
  };
  const list = (schemes || []).filter((s) => !q.trim() || `${s.name} ${s.desc} ${s.benefit}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="stack-sm screen-in">
      <AppHeader title={t('सरकारी कृषि योजनाएँ', 'Government Schemes')} onBack={onBack} />
      <SearchBar value={q} onChange={setQ} placeholder={t('योजना खोजें (PM-KISAN, PMFBY)...', 'Search schemes...')} />
      {list.map((s) => {
        const isSaved = saved.includes(s.id);
        return (
          <div key={s.id} className="ra-card stack-xs">
            <div className="row-between" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="ra-card-title">{s.name}</div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--primary)', marginTop: 2 }}>{s.benefit}</div>
              </div>
              <button onClick={() => toggleSave(s.id)} className="btn-reset ra-icon-btn" style={{ color: isSaved ? 'var(--primary)' : 'var(--text-muted)' }} aria-label="Save scheme">
                <Bookmark size={17} fill={isSaved ? 'currentColor' : 'none'} />
              </button>
            </div>
            <p className="ra-card-sub">{s.desc}</p>
            {s.eligibility && (
              <div className="ra-meta"><strong>{t('पात्रता:', 'Eligibility:')}</strong> {s.eligibility}</div>
            )}
            {(s.documents || []).length > 0 && (
              <div className="ra-meta"><strong>{t('दस्तावेज़:', 'Documents:')}</strong> {s.documents.join(', ')}</div>
            )}
            {s.howToApply && (
              <div className="ra-meta"><strong>{t('आवेदन प्रक्रिया:', 'How to Apply:')}</strong> {s.howToApply}</div>
            )}
            <div className="row-between" style={{ paddingTop: 6, borderTop: '1px solid var(--divider)' }}>
              <StatusBadge tone="success">{s.status}</StatusBadge>
              <a href={s.url} target="_blank" rel="noreferrer" className="ra-section-link" style={{ fontSize: 12.5 }}>
                <span>{t('आधिकारिक वेबसाइट', 'Official Portal')}</span> <ExternalLink size={13} />
              </a>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ArticlesScreen({ lang, articles, initialOpenId = null, onBack }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [openId, setOpenId] = useState(initialOpenId);
  const [speaking, setSpeaking] = useState(false);
  const opened = (articles || []).find((a) => a.id === openId);

  const toggleSpeak = (txt) => {
    if (speaking) { stopSpeaking(); setSpeaking(false); return; }
    setSpeaking(true);
    speakHindi(txt, lang, () => setSpeaking(false));
  };

  if (opened) {
    return (
      <div className="stack screen-in">
        <AppHeader title={t('लेख विवरण', 'Article')} onBack={() => { stopSpeaking(); setOpenId(null); }} />
        <article className="ra-card stack-sm">
          <div className="row-between">
            <StatusBadge tone="info">{opened.tag}</StatusBadge>
            <AudioControls speaking={speaking} onToggle={() => toggleSpeak(`${opened.title}। ${opened.summary}`)} labelListen={t('सुनें', 'Listen')} labelStop={t('रोकें', 'Stop')} />
          </div>
          <h2 style={{ fontSize: 18.5, fontWeight: 700, lineHeight: 1.35 }}>{opened.title}</h2>
          <p className="ra-card-sub" style={{ fontSize: 14.5, lineHeight: 1.65 }}>{opened.summary}</p>
          <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${opened.title}\n${opened.summary}`)}`, '_blank')} className="btn-reset ra-btn outline compact">
            <Share2 size={15} /> {t('शेयर करें', 'Share')}
          </button>
        </article>
      </div>
    );
  }

  return (
    <div className="stack-sm screen-in">
      <AppHeader title={t('खेती लेख व समाचार', 'Articles & News')} onBack={onBack} />
      {(articles || []).map((a) => (
        <button key={a.id} onClick={() => setOpenId(a.id)} className="btn-reset ra-card stack-xs" style={{ textAlign: 'left' }}>
          <div className="row-between"><StatusBadge tone="info">{a.tag}</StatusBadge><span className="ra-meta">{a.readTime}</span></div>
          <div className="ra-card-title">{a.title}</div>
          <p className="ra-card-sub">{a.summary}</p>
        </button>
      ))}
    </div>
  );
}

export function ProfileScreen({
  lang,
  onToggleLang,
  farmerName,
  setFarmerName,
  locationName = 'Jaipur, RJ',
  savedFarmsCount = 0,
  reportsCount = 0,
  onNavigate,
  onBack,
  onShowToast,
}) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const { mode, setMode } = useTheme();
  const [nameInput, setNameInput] = useState(farmerName);
  const [feedback, setFeedback] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const savedSchemesCount = (() => {
    try { return JSON.parse(localStorage.getItem('ram_agro_saved_schemes') || '[]').length; } catch { return 0; }
  })();
  const savedNatCount = (() => {
    try { return JSON.parse(localStorage.getItem('ram_agro_saved_nat') || '[]').length; } catch { return 0; }
  })();

  const saveProfile = () => {
    const clean = nameInput.trim();
    setFarmerName(clean);
    localStorage.setItem('ram_agro_farmer_name', clean);
    onShowToast(t('प्रोफ़ाइल सेव हो गई', 'Profile saved'));
  };

  const resetAppData = async () => {
    try {
      await Promise.all([
        db.farms.clear(),
        db.diary.clear(),
        db.reports.clear(),
        db.tokens.clear(),
        db.calculations.clear(),
        db.chats.clear(),
      ]);
      localStorage.removeItem('ram_agro_reports');
      localStorage.removeItem('ram_agro_onboarded');
      localStorage.removeItem('ram_agro_saved_schemes');
      localStorage.removeItem('ram_agro_saved_nat');
      localStorage.removeItem('ram_agro_harvests');
    } catch {}
    setConfirmReset(false);
    window.location.reload();
  };

  const exportAllData = async () => {
    try {
      const [farms, diary, reports, tokens, calcs, chats] = await Promise.all([
        db.farms.toArray(),
        db.diary.toArray(),
        db.reports.toArray(),
        db.tokens.toArray(),
        db.calculations.toArray(),
        db.chats.toArray(),
      ]);
      const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), farmerName, locationName, farms, diary, reports, tokens, calcs, chats }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ram-agro-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onShowToast(t('डेटा एक्सपोर्ट हो गया', 'Data exported'));
    } catch {
      onShowToast(t('एक्सपोर्ट विफल', 'Export failed'));
    }
  };

  const sendFeedback = async () => {
    if (!feedback.trim()) return;
    await postJson('/api/feedback', { name: farmerName || 'Farmer', message: feedback.trim() });
    setFeedback('');
    onShowToast(t('प्रतिक्रिया भेज दी गई — धन्यवाद!', 'Feedback submitted — thank you!'));
  };

  const shortcuts = [
    { label: t('मेरा खेत व डायरी', 'My Farms'), Icon: FarmBoundaryIcon, bg: 'var(--green-tint)', fg: 'var(--primary)', go: () => onNavigate?.('farms') },
    { label: t('जाँच रिपोर्ट्स', 'Scan Reports'), Icon: FileText, bg: 'var(--sky-card)', fg: 'var(--info)', go: () => onNavigate?.('reports') },
    { label: t('प्राकृतिक खेती (18)', 'Natural (18)'), Icon: Sprout, bg: 'var(--green-tint)', fg: 'var(--primary)', go: () => onNavigate?.('natural') },
    { label: t('सरकारी योजनाएँ', 'Schemes'), Icon: Landmark, bg: 'var(--yellow-card)', fg: 'var(--warning)', go: () => onNavigate?.('schemes') },
    { label: t('Ram Agro AI', 'AI History'), Icon: Sparkles, bg: 'var(--sky-card)', fg: 'var(--info)', go: () => onNavigate?.('agrigpt') },
    { label: t('खाद गणना (NPK)', 'NPK Calc'), Icon: Calculator, bg: 'var(--yellow-card)', fg: 'var(--warning)', go: () => onNavigate?.('calculator') },
    { label: t('दाना व मिट्टी', 'Seed & Soil'), Icon: WheatIcon, bg: 'var(--green-tint)', fg: 'var(--primary)', go: () => onNavigate?.('grain') },
    { label: t('खाद QR टोकन', 'QR Token'), Icon: QrCode, bg: 'var(--sky-card)', fg: 'var(--info)', go: () => onNavigate?.('token') },
    { label: t('मंडी व बाज़ार', 'Mandi'), Icon: TrendingUp, bg: 'var(--green-tint)', fg: 'var(--primary)', go: () => onNavigate?.('bazaar', { tab: 'mandi' }) },
    { label: t('नज़दीकी डीलर', 'Dealers'), Icon: Store, bg: 'var(--peach)', fg: 'var(--warning)', go: () => onNavigate?.('dealers') },
    { label: t('लेख व सलाह', 'Articles'), Icon: BookOpen, bg: 'var(--sky-card)', fg: 'var(--info)', go: () => onNavigate?.('articles') },
    { label: t('सूचनाएँ', 'Alerts'), Icon: Bell, bg: 'var(--green-tint)', fg: 'var(--primary)', go: () => onNavigate?.('notifications') },
  ];

  return (
    <div className="stack screen-in">
      <AppHeader title={t('प्रोफ़ाइल व सेटिंग्स', 'Profile & Settings')} onBack={onBack} />

      {/* Farmer Profile Hero */}
      <section className="ra-card mint stack-sm">
        <div className="row" style={{ gap: 12 }}>
          <div style={{ width: 52, height: 52, borderRadius: 99, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 21, fontWeight: 700, flexShrink: 0 }}>
            {(farmerName || 'क')[0]}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="ra-card-title" style={{ fontSize: 16 }}>{farmerName || t('किसान भाई', 'Farmer')}</div>
            <div className="ra-meta row" style={{ gap: 4, marginTop: 2 }}><MapPin size={12} /> <span className="truncate">{locationName}</span></div>
          </div>
          <StatusBadge tone="success">{t('100% मुफ़्त', 'Free')}</StatusBadge>
        </div>

        <div className="grid-4" style={{ textAlign: 'center' }}>
          <div className="ra-card" style={{ padding: 7 }}><div className="tabular" style={{ fontWeight: 700 }}>{savedFarmsCount}</div><div className="ra-meta" style={{ fontSize: 10.5 }}>{t('खेत', 'Farms')}</div></div>
          <div className="ra-card" style={{ padding: 7 }}><div className="tabular" style={{ fontWeight: 700 }}>{reportsCount}</div><div className="ra-meta" style={{ fontSize: 10.5 }}>{t('रिपोर्ट', 'Reports')}</div></div>
          <div className="ra-card" style={{ padding: 7 }}><div className="tabular" style={{ fontWeight: 700 }}>{savedNatCount}</div><div className="ra-meta" style={{ fontSize: 10.5 }}>{t('उत्पाद', 'Saved')}</div></div>
          <div className="ra-card" style={{ padding: 7 }}><div className="tabular" style={{ fontWeight: 700 }}>{savedSchemesCount}</div><div className="ra-meta" style={{ fontSize: 10.5 }}>{t('योजनाएँ', 'Schemes')}</div></div>
        </div>
      </section>

      {/* All Shortcuts */}
      <section className="stack-xs">
        <div className="ra-card-title">{t('मेरी सेवाएँ व सहेजा डेटा', 'My Features & Saved Data')}</div>
        <div className="ra-services-grid">
          {shortcuts.map(({ label, Icon, bg, fg, go }) => (
            <button key={label} onClick={go} className="btn-reset ra-service-tile">
              <div className="ra-service-icon" style={{ background: bg, color: fg, borderRadius: 12 }}><Icon size={20} /></div>
              <span className="ra-service-lbl">{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Farmer Details, Theme & Language */}
      <section className="ra-card stack-sm">
        <div className="ra-card-title">{t('थीम, भाषा व किसान विवरण', 'Theme, Language & Details')}</div>
        <div className="ra-seg three">
          <button className={mode === 'light' ? 'active' : ''} onClick={() => setMode('light')}><span className="row" style={{ justifyContent: 'center', gap: 4 }}><Sun size={14} /> {t('लाइट', 'Light')}</span></button>
          <button className={mode === 'dark' ? 'active' : ''} onClick={() => setMode('dark')}><span className="row" style={{ justifyContent: 'center', gap: 4 }}><Moon size={14} /> {t('डार्क', 'Dark')}</span></button>
          <button className={mode === 'system' ? 'active' : ''} onClick={() => setMode('system')}><span className="row" style={{ justifyContent: 'center', gap: 4 }}><Monitor size={14} /> {t('सिस्टम', 'Auto')}</span></button>
        </div>
        <div className="row-between">
          <span className="row" style={{ fontWeight: 600 }}><Globe size={17} /> {t('भाषा', 'Language')}</span>
          <button onClick={onToggleLang} className="btn-reset ra-chip active">{lang === 'en' ? 'English → हिंदी' : 'हिंदी → English'}</button>
        </div>
        <div>
          <label className="ra-label">{t('आपका नाम', 'Farmer Name')}</label>
          <input className="ra-input" value={nameInput} onChange={(e) => setNameInput(e.target.value)} />
        </div>
        <PrimaryButton onClick={saveProfile}>{t('सेव करें', 'Save Profile')}</PrimaryButton>
      </section>

      {/* Data Export & Support */}
      <section className="ra-card stack-sm">
        <div className="ra-card-title">{t('डेटा बैकअप व सहायता', 'Data Export & Support')}</div>
        <PrimaryButton variant="outline" compact onClick={exportAllData}>
          <Download size={15} /> {t('मेरा डेटा एक्सपोर्ट करें (JSON)', 'Export My Data (JSON)')}
        </PrimaryButton>
        <div className="row" style={{ gap: 6 }}>
          <input className="ra-input" placeholder={t('सुझाव या समस्या लिखें...', 'Send feedback or support note...')} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
          <button onClick={sendFeedback} className="btn-reset ra-icon-btn" style={{ background: 'var(--green-tint)', color: 'var(--primary)' }} aria-label="Send feedback">
            <MessageSquare size={17} />
          </button>
        </div>
        <div className="ra-meta row" style={{ gap: 5 }}><ShieldCheck size={14} color="var(--primary)" /> {t('आपका डेटा केवल आपके फ़ोन में सुरक्षित रहता है।', 'Your farm data stays private on your device.')}</div>
      </section>

      {/* Protected Server-Authenticated Admin Dashboard Link */}
      <button onClick={() => onNavigate?.('admin')} className="btn-reset ra-card row-between" style={{ textAlign: 'left' }}>
        <div className="row" style={{ gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 99, background: 'var(--sky-card)', color: 'var(--info)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Lock size={17} /></div>
          <div>
            <div className="ra-card-title" style={{ fontSize: 14 }}>{t('एडमिन डैशबोर्ड (सुरक्षित)', 'Admin Dashboard (Protected)')}</div>
            <div className="ra-meta">{t('सर्वर लॉगिन द्वारा सुरक्षित प्रबंधन', 'Server-authenticated management')}</div>
          </div>
        </div>
        <StatusBadge tone="info">Admin</StatusBadge>
      </button>

      <div className="ra-card row" style={{ gap: 8, background: 'var(--surface-2)' }}>
        <Info size={16} color="var(--primary)" />
        <span className="ra-meta">Ram Agro AI · v4.0.0 · com.ramagro.ai · 100% Free</span>
      </div>

      <button onClick={() => setConfirmReset(true)} className="btn-reset ra-btn danger compact">
        {t('स्थानीय डेटा रीसेट करें / परिचय फिर देखें', 'Reset Local Data / Replay Intro')}
      </button>

      <ConfirmDialog
        open={confirmReset}
        title={t('ऐप डेटा रीसेट करें?', 'Reset local app data?')}
        message={t('इससे इस फ़ोन में सेव सभी स्थानीय खेत, रिपोर्ट और चैट हट जाएंगे। पहले JSON बैकअप ले लें।', 'This clears saved farms, reports, and chats on this device. Export JSON backup first.')}
        confirmLabel={t('रीसेट करें', 'Reset')}
        cancelLabel={t('रद्द करें', 'Cancel')}
        onConfirm={resetAppData}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
