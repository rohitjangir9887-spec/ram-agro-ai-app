import React, { useState } from 'react';
import { Phone, MapPin, ExternalLink, Bookmark, Share2, Sun, Moon, Monitor, Globe, Info, ShieldCheck, UserRound, Leaf, Map, Search, CloudSun, BookOpen, Calculator, Wheat, QrCode, MessageCircle, Store, Landmark, Newspaper, FileText, Bell, ChevronRight } from 'lucide-react';
import { AppHeader, AudioControls, PrimaryButton, SearchBar, StatusBadge } from '../components/ui/UiKit';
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
      {!list.length&&<div className="ra-card stack-xs"><MapPin size={24}/><p>{t('सत्यापित विक्रेता उपलब्ध नहीं।','Verified dealers unavailable.')}</p><a href="https://rajkisan.rajasthan.gov.in/" target="_blank" rel="noreferrer">{t('राज किसान पोर्टल','Raj Kisan portal')}</a></div>}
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
    </div>
  );
}

export function SchemesScreen({ lang, schemes, onBack, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [q, setQ] = useState('');
  const [region,setRegion]=useState('all');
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
  const list = (schemes || []).filter(s => (region==='all'||s.status===region) && (!q.trim() || `${s.name} ${s.benefit} ${s.desc}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="stack-sm screen-in">
      <AppHeader title={t('सरकारी योजनाएँ', 'Government Schemes')} onBack={onBack} />
      <SearchBar value={q} onChange={setQ} placeholder={t('योजना खोजें (PM-KISAN, बीमा)...', 'Search schemes...')} />
      <div className="ra-chips">{[['all','सभी','All'],['केंद्र','केंद्र','Central'],['राजस्थान','राजस्थान','Rajasthan']].map(([id,h,e])=><button key={id} className={'btn-reset ra-chip '+(region===id?'active':'')} onClick={()=>setRegion(id)}>{t(h,e)}</button>)}</div>
      <p className="ra-meta">{t('पात्रता, आवेदन व अंतिम तिथि आधिकारिक पोर्टल पर जाँचें।','Check eligibility, application and deadlines on the official portal.')}</p>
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
      {!articles?.length&&<section className="ra-card stack"><p>{t('नए सत्यापित लेख उपलब्ध नहीं।','No verified articles available.')}</p><a href="https://icar.org.in/" target="_blank" rel="noreferrer">ICAR</a><a href="https://agricoop.gov.in/" target="_blank" rel="noreferrer">{t('कृषि मंत्रालय','Agriculture Ministry')}</a></section>}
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

export function ProfileScreen({ lang, onToggleLang, farmerName, setFarmerName, locationName, savedFarmsCount, reportsCount, health, onNavigate, onBack, onRefreshHealth, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const { mode, setMode } = useTheme();
  const [nameInput, setNameInput] = useState(farmerName);
  const [backendInput, setBackendInput] = useState(getBackendUrl());
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [photo,setPhoto]=useState(()=>localStorage.getItem('ram_agro_profile_photo')||'');
  const pickPhoto=(e)=>{const f=e.target.files?.[0];if(!f)return;if(f.size>1024*1024)return onShowToast(t('1 MB से छोटी फोटो चुनें','Choose a photo under 1 MB'));const r=new FileReader();r.onload=()=>{try{localStorage.setItem('ram_agro_profile_photo',r.result);setPhoto(r.result)}catch{onShowToast(t('फोटो सेव नहीं हुई','Photo not saved'))}};r.readAsDataURL(f)};

  const saveSettings = () => {
    const clean = nameInput.trim();
    setFarmerName(clean);
    localStorage.setItem('ram_agro_farmer_name', clean);
    setBackendUrl(backendInput);
    onRefreshHealth?.();
    onShowToast(t('सेटिंग्स सेव हो गईं', 'Settings saved'));
  };

  return (
    <div className="stack screen-in">
      <AppHeader title={t('प्रोफ़ाइल व सेटिंग्स', 'Profile & Settings')} onBack={onBack} />

      {/* Farmer Profile Card */}
      <section className="ra-card mint row" style={{ gap: 12 }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 99,
            background: 'var(--primary)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 20,
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {photo?<img src={photo} alt="Profile" style={{width:'100%',height:'100%',borderRadius:'50%',objectFit:'cover'}}/>:<UserRound size={28}/>}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="ra-card-title" style={{ fontSize: 16 }}>{farmerName || t('किसान भाई', 'Farmer')}</div>
          <div className="ra-meta">{locationName||t('आपके फोन पर सुरक्षित प्रोफ़ाइल', 'Profile stored on this device')}</div><label className="premium-text-link">{t('फोटो बदलें','Change photo')}<input type="file" accept="image/*" hidden onChange={pickPhoto}/></label>
        </div>
      </section>

      <div className="grid-2"><button className="btn-reset ra-card" onClick={()=>onNavigate('farms')}><strong>{savedFarmsCount??0}</strong> · {t('खेत','Farms')}</button><button className="btn-reset ra-card" onClick={()=>onNavigate('reports')}><strong>{reportsCount??0}</strong> · {t('रिपोर्ट','Reports')}</button></div><h2 className="premium-section-title">{t('मेरे कृषि उपकरण','My farming tools')}</h2>
      <div className="premium-services">{[[Map,'मेरे खेत','My farms','farms'],[BookOpen,'खेत डायरी','Farm diary','farms'],[Leaf,'प्राकृतिक खेती','Natural farming','natural'],[Calculator,'उर्वरक कैलकुलेटर','Fertilizer','calculator'],[Wheat,'अनाज गणना','Grain calculator','grain'],[QrCode,'खाद QR','Fertilizer QR','token'],[MessageCircle,'कृषि AI','Agri AI','agrigpt'],[Store,'पास के विक्रेता','Dealers','dealers'],[Landmark,'सरकारी योजनाएँ','Schemes','schemes'],[Newspaper,'समाचार','News','articles'],[FileText,'मेरी रिपोर्ट','Reports','reports'],[Bell,'सूचनाएँ','Notifications','notifications'],[CloudSun,'मौसम','Weather','weather'],[MapPin,'GPS नक्शा','GPS map','map'],[Store,'बाज़ार व मंडी','Market','bazaar'],[Search,'खोजें','Search','search']].map(([I,h,e,d])=><button key={e} className="btn-reset premium-tile" onClick={()=>onNavigate(d)}><I size={20}/><span>{t(h,e)}</span></button>)}</div>
      <button className="btn-reset premium-tile tone-0" onClick={()=>onNavigate('admin')}><ShieldCheck size={21}/>{t('व्यवस्थापक डैशबोर्ड (अधिकृत)','Admin dashboard (authorized)')}<ChevronRight size={16}/></button>
      {/* Theme Selector (Light / Dark / System) */}
      <section className="ra-card stack-sm">
        <div className="ra-card-title">{t('ऐप थीम', 'Appearance')}</div>
        <div className="ra-seg three">
          <button className={mode === 'light' ? 'active' : ''} onClick={() => setMode('light')}><span className="row" style={{ justifyContent: 'center', gap: 4 }}><Sun size={14} /> {t('लाइट', 'Light')}</span></button>
          <button className={mode === 'dark' ? 'active' : ''} onClick={() => setMode('dark')}><span className="row" style={{ justifyContent: 'center', gap: 4 }}><Moon size={14} /> {t('डार्क', 'Dark')}</span></button>
          <button className={mode === 'system' ? 'active' : ''} onClick={() => setMode('system')}><span className="row" style={{ justifyContent: 'center', gap: 4 }}><Monitor size={14} /> {t('सिस्टम', 'Auto')}</span></button>
        </div>
      </section>

      {/* Personal Info & Language */}
      <section className="ra-card stack-sm">
        <div className="row-between">
          <span className="row" style={{ fontWeight: 600 }}><Globe size={17} /> {t('भाषा', 'Language')}</span>
          <button onClick={onToggleLang} className="btn-reset ra-chip active">{lang === 'en' ? 'English → हिंदी' : 'हिंदी → English'}</button>
        </div>
        <div>
          <label className="ra-label">{t('आपका नाम', 'Farmer Name')}</label>
          <input className="ra-input" value={nameInput} onChange={(e) => setNameInput(e.target.value)} />
        </div>
        <PrimaryButton onClick={saveSettings}>{t('सेव करें', 'Save Settings')}</PrimaryButton>
      </section>

      {/* Collapsible Advanced / Developer Settings */}
      <section className="ra-card stack-xs">
        <button
          onClick={() => setShowAdvanced((v) => !v)}
          className="btn-reset row-between"
          style={{ width: '100%', padding: '2px 0' }}
        >
          <span className="row" style={{ gap: 6, fontWeight: 600, fontSize: 14 }}>
            <ShieldCheck size={17} color="var(--primary)" />
            {t('उन्नत सेटिंग्स (Advanced)', 'Advanced Settings')}
          </span>
          <span className="ra-meta">{showAdvanced ? t('छुपाएँ', 'Hide') : t('खोलें', 'Show')}</span>
        </button>

        {showAdvanced && (
          <div className="stack-xs" style={{ paddingTop: 8, borderTop: '1px solid var(--divider)' }}>
            <div>
              <label className="ra-label">{t('Backend URL (Cloudflare Worker / D1)', 'Backend URL (Optional — Cloudflare Worker)')}</label>
              <input className="ra-input" placeholder="https://ram-agro-worker.workers.dev" value={backendInput} onChange={(e) => setBackendInput(e.target.value)} />
            </div>
            <div className="ra-row-item"><span className="ra-card-sub">KCC / ICAR Offline FAQ (Dexie)</span><StatusBadge tone="success">Offline Live</StatusBadge></div>
            <div className="ra-row-item"><span className="ra-card-sub">MET Norway (+ Open-Meteo)</span><StatusBadge tone="success">Public Free</StatusBadge></div>
            <div className="ra-row-item"><span className="ra-card-sub">OpenStreetMap + Turf.js</span><StatusBadge tone="success">Free</StatusBadge></div>
            <div className="ra-row-item"><span className="ra-card-sub">SoilGrids + NASA POWER</span><StatusBadge tone="info">Estimates</StatusBadge></div>
            <div className="ra-row-item"><span className="ra-card-sub">Backend / DB</span><StatusBadge tone={health?.mongo === 'connected' ? 'success' : 'warning'}>{health?.mongo === 'connected' ? 'Connected' : 'Local Dexie'}</StatusBadge></div>
            <div className="ra-row-item"><span className="ra-card-sub">NVIDIA NIM</span><StatusBadge tone="warning">{health?.nvidia === "configured" ? "Configured" : "Not configured"}</StatusBadge></div>
          </div>
        )}
      </section>

      <div className="ra-card sand row" style={{ gap: 8 }}>
        <Info size={16} color="var(--text-2)" />
        <span className="ra-meta">Ram Agro AI v4.0.0 · Package: com.ramagro.ai · 100% Free</span>
      </div>
    </div>
  );
}
