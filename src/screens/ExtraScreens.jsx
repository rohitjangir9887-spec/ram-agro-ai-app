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
  KeyRound,
  Eye,
  EyeOff,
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
} from 'lucide-react';
import { AppHeader, AudioControls, PrimaryButton, SearchBar, StatusBadge } from '../components/ui/UiKit';
import { FarmBoundaryIcon, WheatIcon } from '../components/AgriIcons';
import { getBackendUrl, setBackendUrl, speakHindi, stopSpeaking } from '../services/api';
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
          <div className="row-between" style={{ alignItems: 'flex-start' }}>
            <div><div className="ra-card-title">{d.name}</div><div className="ra-meta">{d.type} · {d.distance}</div></div>
            <a href={`tel:${d.phone}`} className="ra-chip active" style={{ textDecoration: 'none' }}><Phone size={13} /> {t('कॉल', 'Call')}</a>
          </div>
          <div className="row ra-meta" style={{ gap: 4 }}><MapPin size={13} /> {d.address}</div>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {(d.stock || []).map((s) => <StatusBadge key={s} tone="neutral">{s}</StatusBadge>)}
          </div>
        </div>
      ))}
      {!list.length&&<p className="ra-meta">{t('सत्यापित विक्रेता उपलब्ध नहीं','No verified dealers available')}</p>}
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
      onShowToast?.(next.includes(id) ? t('योजना सेव हुई', 'Scheme saved') : t('सेव से हटाई गई', 'Removed'));
      return next;
    });
  };
  const list = (schemes || []).filter((s) => !q.trim() || `${s.name} ${s.benefit} ${s.desc}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="stack-sm screen-in">
      <AppHeader title={t('सरकारी योजनाएँ', 'Government Schemes')} onBack={onBack} />
      <SearchBar value={q} onChange={setQ} placeholder={t('योजना खोजें (PM-KISAN, बीमा)...', 'Search schemes...')} />
      {list.map((s) => {
        const isSaved = saved.includes(s.id);
        return (
          <div key={s.id} className="ra-card stack-xs">
            <div className="row-between" style={{ alignItems: 'flex-start' }}>
              <div className="ra-card-title">{s.name}</div>
              <button onClick={() => toggleSave(s.id)} className="btn-reset ra-icon-btn" style={{ minWidth: 32, minHeight: 32, color: isSaved ? 'var(--primary)' : 'var(--text-muted)' }} aria-label="Save">
                <Bookmark size={17} fill={isSaved ? 'currentColor' : 'none'} />
              </button>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <StatusBadge tone="success">{s.status}</StatusBadge>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>{s.benefit}</span>
            </div>
            <p className="ra-card-sub">{s.desc}</p>
            <a href={s.url} target="_blank" rel="noreferrer" className="ra-btn soft compact" style={{ marginTop: 4 }}>
              <span>{t('आधिकारिक पोर्टल खोलें', 'Official Portal')}</span> <ExternalLink size={14} />
            </a>
          </div>
        );
      })}
    </div>
  );
}

export function ArticlesScreen({ lang, articles, initialOpenId = null, onBack }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [active, setActive] = useState(() => (articles || []).find((a) => a.id === initialOpenId) || null);
  const [speaking, setSpeaking] = useState(false);

  if (active) {
    const toggle = () => {
      if (speaking) { stopSpeaking(); setSpeaking(false); return; }
      setSpeaking(true);
      speakHindi(`${active.title}। ${active.summary}`, lang, () => setSpeaking(false));
    };
    return (
      <div className="stack screen-in">
        <AppHeader
          title={t('लेख विवरण', 'Article')}
          onBack={() => { stopSpeaking(); setSpeaking(false); setActive(null); }}
          right={<button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${active.title}\n${active.summary}`)}`, '_blank')} className="btn-reset ra-icon-btn"><Share2 size={18} /></button>}
        />
        <article className="ra-card stack-sm">
          <div className="row-between">
            <StatusBadge tone="info">{active.tag}</StatusBadge>
            <AudioControls speaking={speaking} onToggle={toggle} labelListen={t('सुनें', 'Listen')} labelStop={t('रोकें', 'Stop')} />
          </div>
          <h2 style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.35 }}>{active.title}</h2>
          <div className="ra-meta">{active.readTime} · {t('संदर्भ लेख', 'Reference article')}</div>
          <p style={{ fontSize: 14.5, lineHeight: 1.68, color: 'var(--text-2)' }}>{active.summary}</p>
        </article>
      </div>
    );
  }

  return (
    <div className="stack-sm screen-in">
      <AppHeader title={t('लेख व कृषि समाचार', 'Articles & News')} onBack={onBack} />
      {(articles || []).map((a) => (
        <button key={a.id} onClick={() => setActive(a)} className="btn-reset ra-card stack-xs" style={{ textAlign: 'left', width: '100%' }}>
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
  locationName = '',
  savedFarmsCount = 0,
  reportsCount = 0,
  health,
  onNavigate,
  onBack,
  onRefreshHealth,
  onShowToast,
}) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const { mode, setMode } = useTheme();
  const [nameInput, setNameInput] = useState(farmerName);
  const [backendInput, setBackendInput] = useState(getBackendUrl());
  const [showAdmin,setShowAdmin]=useState(false);

  const saveSettings = () => {
    const clean = nameInput.trim();
    setFarmerName(clean);
    localStorage.setItem('ram_agro_farmer_name', clean);

    onRefreshHealth?.();
    onShowToast(t('प्रोफ़ाइल सेव हुई', 'Profile saved'));
  };


  const allFeatures = [
    { label: t('मेरा खेत व डायरी', 'Farms & Diary'), Icon: FarmBoundaryIcon, bg: 'var(--green-tint)', fg: 'var(--primary)', go: () => onNavigate?.('farms') },
    { label: t('लाइव खेत मैप', 'Live Map'), Icon: MapPin, bg: 'var(--sky-card)', fg: 'var(--info)', go: () => onNavigate?.('map') },
    { label: t('फ़सल स्कैनर', 'Crop Scanner'), Icon: Camera, bg: 'var(--green-tint)', fg: 'var(--primary)', go: () => onNavigate?.('scanner') },
    { label: t('प्राकृतिक खेती (18)', 'Natural (18)'), Icon: Sprout, bg: 'var(--pistachio-card)', fg: 'var(--primary)', go: () => onNavigate?.('natural') },
    { label: t('खाद गणना (NPK)', 'NPK Calc'), Icon: Calculator, bg: 'var(--yellow-card)', fg: 'var(--warning)', go: () => onNavigate?.('calculator') },
    { label: t('दाना व मिट्टी', 'Seed & Soil'), Icon: WheatIcon, bg: 'var(--green-tint)', fg: 'var(--primary)', go: () => onNavigate?.('grain') },
    { label: t('खाद QR टोकन', 'QR Token'), Icon: QrCode, bg: 'var(--sky-card)', fg: 'var(--info)', go: () => onNavigate?.('token') },
    { label: t('मंडी भाव', 'Mandi Rates'), Icon: TrendingUp, bg: 'var(--green-tint)', fg: 'var(--primary)', go: () => onNavigate?.('bazaar', { tab: 'mandi' }) },
    { label: t('कृषि बाज़ार', 'Bazaar'), Icon: Store, bg: 'var(--peach)', fg: 'var(--warning)', go: () => onNavigate?.('bazaar', { tab: 'bazaar' }) },
    { label: t('नज़दीकी डीलर', 'Dealers'), Icon: Store, bg: 'var(--sky-card)', fg: 'var(--info)', go: () => onNavigate?.('dealers') },
    { label: t('सरकारी योजनाएँ', 'Schemes'), Icon: Landmark, bg: 'var(--yellow-card)', fg: 'var(--warning)', go: () => onNavigate?.('schemes') },
    { label: t('Ram Agro AI', 'Ram Agro AI'), Icon: Sparkles, bg: 'var(--green-tint)', fg: 'var(--primary)', go: () => onNavigate?.('agrigpt') },
    { label: t('लेख व समाचार', 'Articles'), Icon: BookOpen, bg: 'var(--sky-card)', fg: 'var(--info)', go: () => onNavigate?.('articles') },
    { label: t('रिपोर्ट्स', 'Reports'), Icon: FileText, bg: 'var(--green-tint)', fg: 'var(--primary)', go: () => onNavigate?.('reports') },
    { label: t('मौसम विवरण', 'Weather'), Icon: Sun, bg: 'var(--yellow-card)', fg: 'var(--warning)', go: () => onNavigate?.('weather') },
    { label: t('सूचनाएँ', 'Alerts'), Icon: Bell, bg: 'var(--sky-card)', fg: 'var(--info)', go: () => onNavigate?.('notifications') },
  ];

  return (
    <div className="stack screen-in">
      <AppHeader title={t('प्रोफ़ाइल व सभी सेवाएँ', 'Profile & All Features')} onBack={onBack} />

      {/* Farmer Profile Hero Card */}
      <section className="ra-card mint stack-sm">
        <div className="row" style={{ gap: 12 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 99,
              background: 'var(--primary)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 22,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {(farmerName || 'क')[0]}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="ra-card-title" style={{ fontSize: 16.5 }}>{farmerName || t('किसान भाई', 'Farmer')}</div>
            <div className="ra-meta row" style={{ gap: 4, marginTop: 2 }}>
              <MapPin size={12} /> <span className="truncate">{locationName}</span>
            </div>
          </div>
          <StatusBadge tone="success">{t('100% मुफ़्त', 'Free')}</StatusBadge>
        </div>

        {/* 3-Column Quick Stats */}
        <div className="grid-3" style={{ textAlign: 'center' }}>
          <div className="ra-card" style={{ padding: 8, borderRadius: 12 }}>
            <div className="tabular" style={{ fontSize: 16, fontWeight: 700, color: 'var(--primary)' }}>{savedFarmsCount}</div>
            <div className="ra-meta" style={{ fontSize: 11 }}>{t('सहेजे खेत', 'Farms')}</div>
          </div>
          <div className="ra-card" style={{ padding: 8, borderRadius: 12 }}>
            <div className="tabular" style={{ fontSize: 16, fontWeight: 700, color: 'var(--primary)' }}>{reportsCount}</div>
            <div className="ra-meta" style={{ fontSize: 11 }}>{t('जाँच रिपोर्ट', 'Reports')}</div>
          </div>
          <div className="ra-card" style={{ padding: 8, borderRadius: 12 }}>
            <div className="tabular" style={{ fontSize: 14, fontWeight: 700, color: 'var(--info)' }}>{health?.nvidia==='configured'?'NIM':'Offline'}</div>
            <div className="ra-meta" style={{ fontSize: 11 }}>{t('AI मोड', 'AI Mode')}</div>
          </div>
        </div>
      </section>

      {/* ALL APP FEATURES DIRECTORY */}
      <section className="stack-xs">
        <div className="ra-card-title" style={{ fontSize: 15.5 }}>{t('ऐप के सभी फीचर्स (16 सेवाएँ)', 'All App Features (16)')}</div>
        <div className="ra-services-grid">
          {allFeatures.map(({ label, Icon, bg, fg, go }) => (
            <button key={label} onClick={go} className="btn-reset ra-service-tile">
              <div className="ra-service-icon" style={{ background: bg, color: fg, borderRadius: 12 }}>
                <Icon size={20} />
              </div>
              <span className="ra-service-lbl">{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Personal Info & Theme */}
      <section className="ra-card stack-sm">
        <div className="ra-card-title">{t('ऐप थीम व व्यक्तिगत जानकारी', 'Theme & Personal Info')}</div>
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
        <PrimaryButton onClick={saveSettings}>{t('प्रोफ़ाइल सेव करें', 'Save Profile')}</PrimaryButton>
      </section>

      <section className="ra-card stack-xs">
        <button className="btn-reset row-between" onClick={()=>onNavigate('admin')}><span className="row"><ShieldCheck size={20}/>{t('अधिकृत व्यवस्थापक','Authorized admin')}</span><StatusBadge tone="neutral">{t('प्रवेश','Open')}</StatusBadge></button>
        <button className="btn-reset row-between" onClick={()=>setShowAdmin(v=>!v)}>{t('कनेक्शन पता','Connection address')}<StatusBadge tone="neutral">{showAdmin?'−':'+'}</StatusBadge></button>
        {showAdmin&&<div className="stack-xs"><label className="ra-label">HTTPS Backend URL</label><input className="ra-input" value={backendInput} onChange={e=>setBackendInput(e.target.value)} placeholder="https://your-worker.workers.dev"/><PrimaryButton onClick={()=>{try{let u=new URL(backendInput);if(u.protocol!=='https:')throw Error();setBackendUrl(u.origin);onRefreshHealth?.();onShowToast(t('कनेक्शन सेव हुआ','Connection saved'))}catch{onShowToast(t('सही HTTPS पता दें','Enter a valid HTTPS URL'))}}}>{t('कनेक्शन सेव','Save connection')}</PrimaryButton><p className="ra-meta">{t('AI कुंजियाँ केवल सर्वर में सेट करें।','Configure AI keys server-side only.')}</p></div>}
        <div className="ra-row-item"><span>NVIDIA NIM</span><StatusBadge tone={health?.nvidia==='configured'?'success':'warning'}>{health?.nvidia==='configured'?'Configured':'Unavailable'}</StatusBadge></div>
        <button className="btn-reset ra-btn outline compact" onClick={async()=>{const {db}=await import('../db/offlineDb');const result={};for(const table of ['farms','diary','reports','chats','savedItems','notifications'])result[table]=await db[table].toArray();const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ram-agro-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>{t('मेरा डेटा निर्यात','Export my data')}</button>
        <p className="ra-meta">{t('खेत और रिपोर्ट इस डिवाइस में सुरक्षित रहते हैं। AI को भेजी गई फोटो और सवाल सर्वर पर जाते हैं।','Farms and reports are stored on this device. AI requests send photos and questions to the configured server.')}</p>
      </section>

      <div className="ra-card row" style={{ gap: 8, background: 'var(--surface-2)' }}>
        <Info size={16} color="var(--primary)" />
        <span className="ra-meta">Ram Agro AI v3.0.0 · Package: com.ramagro.ai · 100% Free</span>
      </div>
    </div>
  );
}
