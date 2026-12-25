import React, { useRef, useState } from 'react';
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
  ChevronRight,
  Pencil,
  Download,
  LayoutGrid,
  Settings,
  X,
} from 'lucide-react';
import { AppHeader, AudioControls, PrimaryButton, SearchBar, StatusBadge } from '../components/ui/UiKit';
import { FarmBoundaryIcon, WheatIcon } from '../components/AgriIcons';
import { getBackendUrl, setBackendUrl, speakHindi, stopSpeaking } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import farmerMascot from '../assets/farmer-mascot.webp';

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
  const fileRef = useRef(null);
  const [nameInput, setNameInput] = useState(farmerName);
  const [backendInput, setBackendInput] = useState(getBackendUrl());
  const [showEdit, setShowEdit] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showBackend, setShowBackend] = useState(false);
  const [photo, setPhoto] = useState(() => {
    try { return localStorage.getItem('ram_agro_farmer_photo') || ''; } catch { return ''; }
  });

  const saveSettings = () => {
    const clean = nameInput.trim();
    setFarmerName(clean);
    localStorage.setItem('ram_agro_farmer_name', clean);
    setShowEdit(false);
    onRefreshHealth?.();
    onShowToast(t('प्रोफ़ाइल सेव हुई', 'Profile saved'));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onShowToast(t('सही फ़ोटो चुनें', 'Please select a valid image'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        const dataUrl = canvas.toDataURL('image/webp', 0.82);
        try {
          localStorage.setItem('ram_agro_farmer_photo', dataUrl);
          setPhoto(dataUrl);
          onShowToast(t('फ़ोटो अपडेट हुई', 'Photo updated'));
        } catch {
          onShowToast(t('फ़ोटो सेव नहीं हो सकी', 'Could not save photo'));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const removePhoto = () => {
    try { localStorage.removeItem('ram_agro_farmer_photo'); } catch {}
    setPhoto('');
    onShowToast(t('फ़ोटो हटाई गई', 'Photo removed'));
  };

  const exportData = async () => {
    try {
      const { db } = await import('../db/offlineDb');
      const result = {};
      for (const table of ['farms', 'diary', 'reports', 'chats', 'savedItems', 'notifications']) {
        result[table] = await db[table].toArray();
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ram-agro-data.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onShowToast(t('डेटा डाउनलोड हुआ', 'Data exported'));
    } catch {
      onShowToast(t('डेटा निर्यात नहीं हो सका', 'Export failed'));
    }
  };

  const records = [
    {
      label: t('मेरे खेत व नक्शा', 'My Farms & Map'),
      sub: savedFarmsCount > 0 ? `${savedFarmsCount} ${t('सहेजे गए खेत', 'saved farms')}` : t('खेत जोड़ें व मापें', 'Add & measure farms'),
      Icon: FarmBoundaryIcon,
      bg: 'var(--green-tint)',
      fg: 'var(--primary)',
      go: () => onNavigate?.('map'),
    },
    {
      label: t('स्कैन रिपोर्ट इतिहास', 'Scan Reports History'),
      sub: reportsCount > 0 ? `${reportsCount} ${t('रिपोर्ट सहेजी गईं', 'saved reports')}` : t('फ़सल जाँच रिपोर्ट देखें', 'View saved crop scans'),
      Icon: FileText,
      bg: 'var(--mint-card)',
      fg: 'var(--primary)',
      go: () => onNavigate?.('reports'),
    },
    {
      label: t('प्राकृतिक खेती (18)', 'Natural Farming (18)'),
      sub: t('जीवामृत, नीमास्त्र, पंचगव्य', 'Desi formulations & doses'),
      Icon: Sprout,
      bg: 'var(--pistachio-card)',
      fg: 'var(--primary)',
      go: () => onNavigate?.('natural'),
    },
    {
      label: t('खाद गणना व QR टोकन', 'NPK Calc & QR Token'),
      sub: t('सही खाद मात्रा व टोकन', 'Fertilizer dose & local token'),
      Icon: Calculator,
      bg: 'var(--yellow-card)',
      fg: 'var(--warning)',
      go: () => onNavigate?.('calculator'),
    },
    {
      label: t('सरकारी योजनाएँ', 'Government Schemes'),
      sub: t('PM-KISAN, PMFBY, KCC', 'Eligibility & official links'),
      Icon: Landmark,
      bg: 'var(--sky-card)',
      fg: 'var(--info)',
      go: () => onNavigate?.('schemes'),
    },
    {
      label: t('AI चैट इतिहास', 'AI Chat History'),
      sub: health?.nvidia === 'configured' ? t('NVIDIA NIM सक्रिय', 'NVIDIA NIM ready') : t('RamAgro AI सलाहकार', 'RamAgro AI Assistant'),
      Icon: Sparkles,
      bg: 'var(--green-tint)',
      fg: 'var(--primary)',
      go: () => onNavigate?.('agrigpt'),
    },
    {
      label: t('सभी सेवाएँ (16)', 'All App Features (16)'),
      sub: t('मंडी, बाज़ार, डीलर, लेख व मौसम', 'Mandi, Bazaar, Dealers & more'),
      Icon: LayoutGrid,
      bg: 'var(--surface-2)',
      fg: 'var(--text-secondary)',
      go: () => onNavigate?.('services'),
    },
  ];

  return (
    <div className="stack screen-in" style={{ paddingBottom: 14 }}>
      {/* CURVED BOTANICAL OLIVE-GREEN HERO (Matches Home UI) */}
      <section className="ra-profile-hero" aria-label={t('मेरी प्रोफ़ाइल', 'My Profile')}>
        {/* Rich layered translucent botanical leaves framing avatar */}
        <div className="ra-top-hero-leaves" aria-hidden="true">
          <svg className="ra-leaf-sway-alt" style={{ position: 'absolute', left: -24, top: -16, width: 158, height: 122, opacity: 0.36 }} viewBox="0 0 162 122" fill="none">
            <path d="M4 6C56 10 92 38 118 82C66 80 28 54 4 6Z" fill="#9EE344" />
            <path d="M10 10C48 30 82 54 114 78" stroke="#2D4219" strokeWidth="2.2" strokeLinecap="round" opacity="0.54" />
            <path d="M36 28C48 26 58 26 68 30" stroke="#2D4219" strokeWidth="1.2" strokeLinecap="round" opacity="0.4" />
            <path d="M48 8C92 2 128 18 154 48C116 56 76 44 48 8Z" fill="#78BD2A" opacity="0.86" />
            <path d="M16 48C22 76 42 98 74 112C70 80 50 56 16 48Z" fill="#B6EC60" opacity="0.7" />
          </svg>
          <svg className="ra-leaf-sway" style={{ position: 'absolute', right: -22, top: 2, width: 154, height: 128, opacity: 0.34 }} viewBox="0 0 156 128" fill="none">
            <path d="M148 8C98 10 58 38 30 88C82 86 122 58 148 8Z" fill="#9EE344" />
            <path d="M140 14C100 36 66 58 36 84" stroke="#2D4219" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
            <path d="M118 28C104 28 92 30 82 36" stroke="#2D4219" strokeWidth="1.2" strokeLinecap="round" opacity="0.38" />
            <path d="M136 72C100 66 66 80 42 112C78 118 112 104 136 72Z" fill="#B6EC60" opacity="0.76" />
            <path d="M104 6C74 4 48 16 30 38C60 44 86 32 104 6Z" fill="#78BD2A" opacity="0.65" />
          </svg>
          <svg style={{ position: 'absolute', left: -16, bottom: -6, width: 112, height: 68, opacity: 0.25 }} viewBox="0 0 112 68" fill="none">
            <path d="M0 64C16 28 46 12 88 12C72 46 42 64 0 64Z" fill="#A5D854" />
          </svg>
          <svg style={{ position: 'absolute', left: '16%', bottom: 18, width: 220, height: 110, opacity: 0.3 }} viewBox="0 0 220 110" fill="none">
            <circle cx="24" cy="30" r="2.8" fill="#D5FA8C" />
            <circle cx="152" cy="20" r="2.4" fill="#E3FFAA" />
            <circle cx="192" cy="64" r="2.8" fill="#B6EC60" />
            <circle cx="52" cy="76" r="2.2" fill="#D5FA8C" />
            <circle cx="122" cy="92" r="2" fill="#E3FFAA" />
          </svg>
        </div>

        <div className="ra-profile-hero-bar">
          <div className="row" style={{ gap: 8, minWidth: 0 }}>
            {onBack && (
              <button
                onClick={onBack}
                className="btn-reset ra-hero-pill-btn"
                aria-label={t('पीछे जाएँ', 'Go back')}
                style={{ width: 32, height: 32, padding: 0 }}
              >
                <span style={{ fontSize: 16, lineHeight: 1 }}>←</span>
              </button>
            )}
            <h1 className="ra-profile-hero-title truncate">{t('मेरी प्रोफाइल', 'My Profile')}</h1>
          </div>
          <div className="ra-hero-controls">
            <button
              onClick={() => {
                setNameInput(farmerName);
                setShowEdit(true);
              }}
              className="btn-reset ra-hero-pill-btn"
              aria-label={t('प्रोफाइल संपादित करें', 'Edit profile')}
              title={t('प्रोफाइल संपादित करें', 'Edit profile')}
            >
              <Pencil size={15} />
            </button>
            <button
              onClick={() => setShowAdvanced((v) => !v)}
              className="btn-reset ra-hero-pill-btn"
              aria-label={t('सेटिंग्स', 'Settings')}
              title={t('सेटिंग्स', 'Settings')}
            >
              <Settings size={16} />
            </button>
          </div>
        </div>

        <div className="ra-profile-center">
          <div className="ra-profile-avatar-wrap">
            <img
              src={photo || farmerMascot}
              alt={farmerName || t('किसान मित्र', 'Farmer')}
              className="ra-profile-avatar"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-reset ra-profile-cam-btn"
              aria-label={t('फ़ोटो बदलें', 'Change photo')}
              title={t('फ़ोटो बदलें', 'Change photo')}
            >
              <Camera size={14} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handlePhotoChange}
            />
          </div>
          <h2 className="ra-profile-name truncate">{farmerName || t('किसान मित्र', 'Farmer')}</h2>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              onClick={() => onNavigate?.('weather')}
              className="btn-reset ra-hero-loc"
              aria-label={t('स्थान चुनें', 'Choose location')}
            >
              <MapPin size={13} style={{ flexShrink: 0, color: '#C6F474' }} />
              <span className="truncate">{locationName || t('स्थान चुनें', 'Choose location')}</span>
            </button>
            <span
              className="ra-hero-loc"
              style={{ cursor: 'default', background: 'rgba(182, 236, 96, 0.16)', borderColor: 'rgba(198, 244, 116, 0.35)' }}
            >
              <span style={{ color: '#D7FA95', fontWeight: 700, fontSize: 11.5 }}>{t('100% मुफ़्त', '100% Free')}</span>
            </span>
          </div>
        </div>
      </section>

      {/* FLOATING 3-COLUMN QUICK BAR WITH PASTEL ICON CHIPS */}
      <div className="ra-profile-quickbar">
        <button onClick={() => onNavigate?.('farms')} className="btn-reset ra-profile-qbtn">
          <div className="ra-profile-qico" style={{ background: 'var(--sage-card)', color: 'var(--primary)' }}>
            <FarmBoundaryIcon size={19} />
            {savedFarmsCount > 0 && <span className="ra-profile-qcount tabular">{savedFarmsCount}</span>}
          </div>
          <span>{t('मेरे खेत', 'My Farms')}</span>
        </button>
        <button onClick={() => onNavigate?.('farms')} className="btn-reset ra-profile-qbtn">
          <div className="ra-profile-qico" style={{ background: 'var(--yellow-card)', color: 'var(--warning)' }}>
            <WheatIcon size={19} />
          </div>
          <span>{t('मेरी फसलें', 'My Crops')}</span>
        </button>
        <button onClick={() => onNavigate?.('reports')} className="btn-reset ra-profile-qbtn">
          <div className="ra-profile-qico" style={{ background: 'var(--mint-card)', color: 'var(--primary)' }}>
            <FileText size={18} />
            {reportsCount > 0 && <span className="ra-profile-qcount tabular">{reportsCount}</span>}
          </div>
          <span>{t('रिपोर्ट', 'Reports')}</span>
        </button>
      </div>

      {/* GROUP 1: FARMING RECORDS */}
      <section className="ra-profile-group">
        <svg style={{ position: 'absolute', right: -12, top: -10, width: 78, height: 64, opacity: 0.08, pointerEvents: 'none' }} viewBox="0 0 80 66" fill="none" aria-hidden="true">
          <path d="M76 4C40 6 12 24 4 62C40 60 68 40 76 4Z" fill="#4B632E" />
        </svg>
        <div className="ra-profile-group-title">
          <span>{t('खेती रिकॉर्ड', 'Farming Records')}</span>
          <span className="ra-profile-pill-tag">{t('सभी सुरक्षित', 'Saved locally')}</span>
        </div>
        {records.map(({ label, sub, Icon, bg, fg, go }) => (
          <button key={label} onClick={go} className="btn-reset ra-profile-row">
            <div className="ra-profile-row-left">
              <div className="ra-profile-ico" style={{ background: bg, color: fg }}>
                <Icon size={18} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13.8 }} className="truncate">{label}</div>
                <div className="ra-profile-row-sub truncate">{sub}</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          </button>
        ))}
      </section>

      {/* GROUP 2: APP SETTINGS */}
      <section className="ra-profile-group">
        <div className="ra-profile-group-title">{t('सेटिंग्स', 'Settings')}</div>

        <div className="ra-profile-row">
          <div className="ra-profile-row-left">
            <div className="ra-profile-ico" style={{ background: 'var(--green-tint)', color: 'var(--primary)' }}>
              <Globe size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.8 }}>{t('भाषा', 'Language')}</div>
              <div className="ra-profile-row-sub">{lang === 'en' ? 'English' : 'हिंदी (Devanagari)'}</div>
            </div>
          </div>
          <div className="ra-profile-theme-pills" role="group" aria-label={t('भाषा चुनें', 'Choose language')}>
            <button type="button" className={lang !== 'en' ? 'active' : ''} onClick={() => { if (lang === 'en') onToggleLang(); }}>हिं</button>
            <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => { if (lang !== 'en') onToggleLang(); }}>EN</button>
          </div>
        </div>

        <div className="ra-profile-row">
          <div className="ra-profile-row-left">
            <div className="ra-profile-ico" style={{ background: 'var(--yellow-card)', color: 'var(--warning)' }}>
              {mode === 'dark' ? <Moon size={18} /> : mode === 'system' ? <Monitor size={18} /> : <Sun size={18} />}
            </div>
            <div style={{ fontWeight: 600, fontSize: 13.8 }}>{t('थीम', 'Theme')}</div>
          </div>
          <div className="ra-profile-theme-pills" role="group" aria-label={t('थीम चुनें', 'Choose theme')}>
            <button type="button" className={mode === 'light' ? 'active' : ''} onClick={() => setMode('light')}>{t('लाइट', 'Light')}</button>
            <button type="button" className={mode === 'dark' ? 'active' : ''} onClick={() => setMode('dark')}>{t('डार्क', 'Dark')}</button>
            <button type="button" className={mode === 'system' ? 'active' : ''} onClick={() => setMode('system')}>{t('ऑटो', 'Auto')}</button>
          </div>
        </div>

        <button onClick={() => onNavigate?.('notifications')} className="btn-reset ra-profile-row">
          <div className="ra-profile-row-left">
            <div className="ra-profile-ico" style={{ background: 'var(--sky-card)', color: 'var(--info)' }}>
              <Bell size={18} />
            </div>
            <div style={{ fontWeight: 600, fontSize: 13.8 }}>{t('सूचनाएँ व अलर्ट', 'Notifications')}</div>
          </div>
          <ChevronRight size={17} color="var(--text-muted)" />
        </button>

        <button onClick={exportData} className="btn-reset ra-profile-row">
          <div className="ra-profile-row-left">
            <div className="ra-profile-ico" style={{ background: 'var(--pistachio-card)', color: 'var(--primary)' }}>
              <Download size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.8 }}>{t('मेरा डेटा निर्यात', 'Export My Data')}</div>
              <div className="ra-profile-row-sub">{t('खेत व रिपोर्ट का JSON बैकअप', 'JSON backup of farms & reports')}</div>
            </div>
          </div>
          <ChevronRight size={17} color="var(--text-muted)" />
        </button>

        <button onClick={() => setShowAdvanced((v) => !v)} className="btn-reset ra-profile-row">
          <div className="ra-profile-row-left">
            <div className="ra-profile-ico" style={{ background: 'var(--surface-2)', color: 'var(--text-secondary)' }}>
              <ShieldCheck size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.8 }}>{t('एडवांस्ड व गोपनीयता', 'Advanced & Privacy')}</div>
              <div className="ra-profile-row-sub">{t('व्यवस्थापक, कनेक्शन व ऐप जानकारी', 'Admin, server & app info')}</div>
            </div>
          </div>
          <StatusBadge tone="neutral">{showAdvanced ? '−' : '+'}</StatusBadge>
        </button>

        {showAdvanced && (
          <div className="stack-xs" style={{ padding: '10px 0 12px', borderTop: '1px solid var(--divider)' }}>
            <button className="btn-reset ra-row-item" onClick={() => onNavigate('admin')}>
              <span className="row" style={{ gap: 8 }}><ShieldCheck size={18} />{t('अधिकृत व्यवस्थापक', 'Authorized admin')}</span>
              <StatusBadge tone="neutral">{t('प्रवेश', 'Open')}</StatusBadge>
            </button>
            <button className="btn-reset ra-row-item" onClick={() => setShowBackend((v) => !v)}>
              <span>{t('कनेक्शन पता', 'Connection address')}</span>
              <StatusBadge tone="neutral">{showBackend ? '−' : '+'}</StatusBadge>
            </button>
            {showBackend && (
              <div className="stack-xs">
                <label className="ra-label">HTTPS Backend URL</label>
                <input
                  className="ra-input"
                  value={backendInput}
                  onChange={(e) => setBackendInput(e.target.value)}
                  placeholder="https://your-worker.workers.dev"
                />
                <PrimaryButton
                  onClick={() => {
                    try {
                      const u = new URL(backendInput);
                      if (u.protocol !== 'https:') throw Error();
                      setBackendUrl(u.origin);
                      onRefreshHealth?.();
                      onShowToast(t('कनेक्शन सेव हुआ', 'Connection saved'));
                    } catch {
                      onShowToast(t('सही HTTPS पता दें', 'Enter a valid HTTPS URL'));
                    }
                  }}
                >
                  {t('कनेक्शन सेव', 'Save connection')}
                </PrimaryButton>
                <p className="ra-meta">{t('AI कुंजियाँ केवल सर्वर में सेट करें।', 'Configure AI keys server-side only.')}</p>
              </div>
            )}
            <div className="ra-row-item">
              <span>NVIDIA NIM</span>
              <StatusBadge tone={health?.nvidia === 'configured' ? 'success' : 'warning'}>
                {health?.nvidia === 'configured' ? 'Configured' : 'Unavailable'}
              </StatusBadge>
            </div>
            <p className="ra-meta" style={{ margin: 0 }}>
              {t('खेत और रिपोर्ट इस डिवाइस में सुरक्षित रहते हैं। AI अनुरोध केवल आपके चुने गए सर्वर पर जाते हैं।', 'Farms and reports are stored on this device. AI requests go only to the configured server.')}
            </p>
          </div>
        )}
      </section>

      <div className="ra-card row" style={{ gap: 10, background: 'var(--surface-2)', padding: '11px 14px' }}>
        <svg width="22" height="18" viewBox="0 0 32 26" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
          <path d="M16 22C8 22 2 16 2 7c6 0 11 2 14 7 3-5 8-7 14-7 0 9-6 15-14 15Z" fill="#7AC62E" />
          <path d="M16 22C16 14 20 8 28 5c-1 8-5 15-12 17Z" fill="#4B8E23" />
          <path d="M16 22V12" stroke="#2B4E1A" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text)' }}>Ram Agro AI v3.0.0</div>
          <div className="ra-meta" style={{ fontSize: 11 }}>com.ramagro.ai · 100% Free for Farmers</div>
        </div>
      </div>

      {/* EDIT PROFILE BOTTOM SHEET */}
      {showEdit && (
        <div className="ra-backdrop" style={{ zIndex: 900 }} onClick={() => setShowEdit(false)}>
          <div
            className="ra-sheet stack-sm"
            style={{ paddingBottom: 'calc(var(--nav-h) + 22px + env(safe-area-inset-bottom, 0px))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row-between">
              <div className="ra-card-title" style={{ fontSize: 16 }}>{t('प्रोफाइल संपादित करें', 'Edit Profile')}</div>
              <button className="btn-reset ra-icon-btn" onClick={() => setShowEdit(false)} aria-label={t('बंद करें', 'Close')}>
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="ra-label">{t('आपका नाम', 'Farmer Name')}</label>
              <input
                className="ra-input"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={t('जैसे: रामेश्वर', 'Enter your name')}
                autoFocus
              />
            </div>
            <div className="grid-2">
              <button type="button" className="btn-reset ra-btn outline compact" onClick={() => fileRef.current?.click()}>
                <Camera size={15} /> {t('फ़ोटो बदलें', 'Change Photo')}
              </button>
              {photo ? (
                <button type="button" className="btn-reset ra-btn soft compact" onClick={removePhoto}>
                  {t('फ़ोटो हटाएँ', 'Remove Photo')}
                </button>
              ) : (
                <button type="button" className="btn-reset ra-btn soft compact" onClick={() => setShowEdit(false)}>
                  {t('रद्द करें', 'Cancel')}
                </button>
              )}
            </div>
            <PrimaryButton onClick={saveSettings}>{t('प्रोफ़ाइल सेव करें', 'Save Profile')}</PrimaryButton>
          </div>
        </div>
      )}
    </div>
  );
}
