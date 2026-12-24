import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCheck,
  ChevronRight,
  Camera,
  Calculator,
  QrCode,
  TrendingUp,
  Store,
  Landmark,
  BookOpen,
  Sun,
  MessageSquare,
  FileText,
  Settings,
  Sprout,
} from 'lucide-react';
import { AppHeader, EmptyState, SearchBar, StatusBadge } from '../components/ui/UiKit';
import { FarmBoundaryIcon, WheatIcon } from '../components/AgriIcons';
import { db } from '../db/offlineDb';

export function NotificationsScreen({ lang, onBack, onMarkAllRead }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [items, setItems] = useState([]);

  const load = () => db.notifications.orderBy('id').reverse().toArray().then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);

  const markRead = async () => {
    const all = await db.notifications.toArray().catch(() => []);
    for (const n of all) {
      if (!n.read) await db.notifications.update(n.id, { read: 1 }).catch(() => {});
    }
    load();
    onMarkAllRead?.();
  };

  return (
    <div className="stack-sm screen-in">
      <AppHeader
        title={t('सूचनाएँ', 'Notifications')}
        onBack={onBack}
        right={
          <button onClick={markRead} className="btn-reset ra-icon-btn" aria-label="Mark all read" title={t('सभी पढ़ा चिन्हित करें', 'Mark read')}>
            <CheckCheck size={19} />
          </button>
        }
      />
      {items.length === 0 ? (
        <EmptyState icon={<Bell size={24} />} title={t('कोई सूचना नहीं', 'No notifications')} />
      ) : (
        items.map((n) => (
          <div key={n.id} className={`ra-card ${n.read ? '' : 'sky'} stack-xs`}>
            <div className="row-between">
              <div className="ra-card-title">{n.title}</div>
              {!n.read && <StatusBadge tone="info">{t('नया', 'New')}</StatusBadge>}
            </div>
            <p className="ra-card-sub">{n.body}</p>
          </div>
        ))
      )}
    </div>
  );
}

export function GlobalSearchScreen({ lang, mandiItems = [], articles = [], schemes = [], dealers = [], onNavigate, onBack }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();

  const quickNav = [
    { Icon:Camera, label: t('फ़सल स्कैनर', 'Crop Scanner'), action: () => onNavigate('scanner') },
    { Icon:Sprout, label: t('प्राकृतिक खेती (18 उत्पाद)', 'Natural Farming (18)'), action: () => onNavigate('natural') },
    { Icon:Calculator, label: t('खाद गणना (NPK)', 'Fertilizer Calc'), action: () => onNavigate('calculator') },
    { label: t('दाना हिसाब व मिट्टी', 'Seed & Soil Calc'), action: () => onNavigate('grain') },
    { label: t('लाइव खेत मैप', 'Live Farm Map'), action: () => onNavigate('map') },
    { label: t('खाद QR टोकन', 'Fertilizer QR Token'), action: () => onNavigate('token') },
    { label: t('मंडी भाव', 'Mandi Rates'), action: () => onNavigate('bazaar', { tab: 'mandi' }) },
  ].filter((x) => !term || x.label.toLowerCase().includes(term));

  const mandiHits = term ? mandiItems.filter((m) => `${m.commodity} ${m.market}`.toLowerCase().includes(term)).slice(0, 4) : [];
  const schemeHits = term ? schemes.filter((s) => `${s.name} ${s.desc}`.toLowerCase().includes(term)).slice(0, 3) : [];
  const articleHits = term ? articles.filter((a) => `${a.title} ${a.summary}`.toLowerCase().includes(term)).slice(0, 3) : [];
  const dealerHits = term ? dealers.filter((d) => `${d.name} ${d.address}`.toLowerCase().includes(term)).slice(0, 3) : [];

  return (
    <div className="stack-sm screen-in">
      <AppHeader title={t('खोजें', 'Global Search')} onBack={onBack} />
      <SearchBar value={q} onChange={setQ} placeholder={t('सेवा, फसल, मंडी, योजना खोजें...', 'Search services, crops, mandi...')} />

      {quickNav.length > 0 && (
        <div className="ra-card">
          <div className="ra-card-title" style={{ marginBottom: 6 }}>{t('सेवाएं', 'Services')}</div>
          {quickNav.map((item) => (
            <button key={item.label} onClick={item.action} className="btn-reset ra-row-item">
              <span className="row" style={{ fontWeight: 500,gap:8 }}>{item.Icon?<item.Icon size={18}/>:<ChevronRight size={18}/>} {item.label}</span>
              <ChevronRight size={16} color="var(--text-muted)" />
            </button>
          ))}
        </div>
      )}

      {mandiHits.length > 0 && (
        <div className="ra-card">
          <div className="ra-card-title" style={{ marginBottom: 6 }}>{t('मंडी भाव', 'Mandi Rates')}</div>
          {mandiHits.map((m) => (
            <button key={m.id} onClick={() => onNavigate('bazaar', { tab: 'mandi' })} className="btn-reset ra-row-item">
              <span>{m.commodity} ({m.market})</span>
              <strong className="tabular">₹{m.price}</strong>
            </button>
          ))}
        </div>
      )}

      {schemeHits.map((s) => (
        <button key={s.id} onClick={() => onNavigate('schemes')} className="btn-reset ra-card row-between" style={{ textAlign: 'left' }}>
          <span>{s.name}</span><ChevronRight size={16} />
        </button>
      ))}
      {articleHits.map((a) => (
        <button key={a.id} onClick={() => onNavigate('articles', { openId: a.id })} className="btn-reset ra-card row-between" style={{ textAlign: 'left' }}>
          <span>{a.title}</span><ChevronRight size={16} />
        </button>
      ))}
      {dealerHits.map((d) => (
        <button key={d.id} onClick={() => onNavigate('dealers')} className="btn-reset ra-card row-between" style={{ textAlign: 'left' }}>
          <span>{d.name}</span><ChevronRight size={16} />
        </button>
      ))}
    </div>
  );
}

export function AllServicesScreen({ lang, onNavigate, onBack }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const groups = [
    {
      title: t('फ़सल व खेत प्रबंधन', 'Crop & Farm'),
      items: [
        { label: t('फ़सल स्कैनर', 'Crop Scanner'), Icon: Camera, action: () => onNavigate('scanner') },
        { label: t('मेरा खेत व डायरी', 'My Farms'), Icon: FarmBoundaryIcon, action: () => onNavigate('farms') },
        { label: t('लाइव खेत मैप', 'Live Map'), Icon: FarmBoundaryIcon, action: () => onNavigate('map') },
        { label: t('मौसम विवरण', 'Weather'), Icon: Sun, action: () => onNavigate('weather') },
      ],
    },
    {
      title: t('गणना, प्राकृतिक खेती व टोकन', 'Calculators & Natural'),
      items: [
        { label: t('प्राकृतिक खेती (18)', 'Natural (18)'), Icon: Sprout, action: () => onNavigate('natural') },
        { label: t('खाद गणना (NPK)', 'NPK Calc'), Icon: Calculator, action: () => onNavigate('calculator') },
        { label: t('दाना / मिट्टी / जल', 'Seed & Soil'), Icon: WheatIcon, action: () => onNavigate('grain') },
        { label: t('खाद QR टोकन', 'QR Token'), Icon: QrCode, action: () => onNavigate('token') },
      ],
    },
    {
      title: t('बाज़ार, सलाह व जानकारी', 'Market & Knowledge'),
      items: [
        { label: t('मंडी भाव', 'Mandi Rates'), Icon: TrendingUp, action: () => onNavigate('bazaar', { tab: 'mandi' }) },
        { label: t('कृषि बाज़ार', 'Bazaar'), Icon: Store, action: () => onNavigate('bazaar', { tab: 'bazaar' }) },
        { label: t('नज़दीकी डीलर', 'Dealers'), Icon: Store, action: () => onNavigate('dealers') },
        { label: t('सरकारी योजनाएँ', 'Schemes'), Icon: Landmark, action: () => onNavigate('schemes') },
        { label: t('लेख व समाचार', 'Articles'), Icon: BookOpen, action: () => onNavigate('articles') },
        { label: t('कृषि AI', 'Agri AI'), Icon: MessageSquare, action: () => onNavigate('agrigpt') },
        { label: t('रिपोर्ट्स व सेटिंग्स', 'Reports'), Icon: FileText, action: () => onNavigate('reports') },
        { label: t('प्रोफ़ाइल व सेटिंग्स', 'Settings'), Icon: Settings, action: () => onNavigate('profile') },
      ],
    },
  ];
  return (
    <div className="stack screen-in">
      <AppHeader title={t('सभी सेवाएँ', 'All Services')} onBack={onBack} />
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className="ra-section-title" style={{ marginBottom: 10 }}>{g.title}</h2>
          <div className="ra-services-grid">
            {g.items.map(({ label, Icon, action }) => (
              <button key={label} onClick={action} className="btn-reset ra-service-tile">
                <div className="ra-service-icon" style={{ background: 'var(--green-tint)', color: 'var(--primary)', borderRadius: 12 }}><Icon size={20} /></div>
                <span className="ra-service-lbl">{label}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
