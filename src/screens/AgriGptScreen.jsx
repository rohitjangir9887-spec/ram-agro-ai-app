import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Send,
  Copy,
  Share2,
  Plus,
  Paperclip,
  Square,
  History,
  X,
  ArrowLeft,
  Leaf,
  Bug,
  Sprout,
  Landmark,
  RotateCcw,
  ShieldCheck,
  ExternalLink,
  Search,
  Image as ImageIcon,
  Camera,
  ChevronRight,
} from 'lucide-react';
import { AudioControls, StatusBadge } from '../components/ui/UiKit';
import { RamAiBotIcon } from '../components/AgriIcons';
import { speakHindi, stopSpeaking, postJson } from '../services/api';
import { db } from '../db/offlineDb';

function AnswerText({ text, style }) {
  const rows = String(text || '')
    .split('\n')
    .filter((r) => r.trim().startsWith('|'))
    .map((r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
  if (style === 'table' && rows.length >= 3 && rows[1].every((c) => /^:?-+:?$/.test(c))) {
    return (
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr>
              {rows[0].map((c, i) => (
                <th key={i} style={{ border: '1px solid var(--divider)', padding: 6, background: 'var(--surface-2)', textAlign: 'left' }}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(2).map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} style={{ border: '1px solid var(--divider)', padding: 6 }}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ marginTop: 6 }}>{String(text).split('\n').filter((r) => !r.trim().startsWith('|')).join('\n')}</p>
      </div>
    );
  }
  return <>{text}</>;
}

const STARTERS = [
  { hi: 'गेहूँ में पीला रतुआ के लक्षण व इलाज', en: 'Wheat yellow rust symptoms & cure', Icon: Leaf, color: 'var(--primary)', bg: 'var(--sage-card)' },
  { hi: 'सरसों में माहू कीट की रोकथाम', en: 'Mustard aphid prevention & control', Icon: Bug, color: 'var(--warning)', bg: 'var(--yellow-card)' },
  { hi: 'यूरिया और खाद की सही मात्रा', en: 'Balanced urea & fertilizer dosage', Icon: Sprout, color: 'var(--primary)', bg: 'var(--mint-card)' },
  { hi: 'PM-KISAN व मुफ़्त मिट्टी जाँच', en: 'PM-KISAN & free soil health card', Icon: Landmark, color: 'var(--info)', bg: 'var(--sky-card)' },
];

const STYLES = [
  { id: 'auto', hi: 'सरल जवाब', en: 'Simple' },
  { id: 'normal', hi: 'विस्तार से', en: 'Detailed' },
  { id: 'table', hi: 'तालिका', en: 'Table' },
  { id: 'diagram', hi: 'कदम-दर-कदम', en: 'Step-by-step' },
];

function getQueryForMessage(messages, idx) {
  for (let i = idx - 1; i >= 0; i--) {
    if (messages[i]?.role === 'user' && messages[i]?.text) return messages[i].text.slice(0, 80);
  }
  return 'कृषि फ़सल सलाह';
}

export default function AgriGptScreen({ lang, initialQuestion = '', onBack, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const welcomeMsg = {
    id: 'welcome',
    role: 'assistant',
    text: t(
      'नमस्ते! मैं Ram Agro AI का आधिकारिक कृषि सहायक हूँ। फ़सल रोग, कीट नियंत्रण, खाद मात्रा, प्राकृतिक खेती व सरकारी योजनाओं पर भरोसेमंद जानकारी पाएँ। AI उत्तर के लिए सर्वर कनेक्शन आवश्यक है।',
      'Namaste! I am the official Ram Agro AI agriculture assistant. Get reliable guidance on crop diseases, pests, fertilizers, natural farming, and schemes. AI answers require a configured server.'
    ),
    source: 'Ram Agro AI',
  };

  const [messages, setMessages] = useState([welcomeMsg]);
  const [input, setInput] = useState(initialQuestion);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const endRef = useRef(null);
  const controller = useRef(null);
  const file = useRef(null);
  const [busy, setBusy] = useState(false);
  const [style, setStyle] = useState('auto');
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  const [session, setSession] = useState(() => String(Date.now()));
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    db.chats
      .orderBy('id')
      .toArray()
      .then((saved) => {
        if (saved?.length) {
          const last = saved.at(-1).sessionId;
          setSession(last || 'default');
          setMessages([welcomeMsg, ...saved.filter((m) => m.sessionId === last).slice(-40)]);
        }
      })
      .catch(() => {});
    return () => {
      stopSpeaking();
      controller.current?.abort();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const send = async (override) => {
    const text = (override ?? input).trim() || (image ? t('इस फ़ोटो की जाँच करें', 'Analyze this photo') : '');
    if ((!text && !image) || busy) return;
    const uMsg = { id: 'u_' + Date.now(), role: 'user', text, image, sessionId: session, createdAt: new Date().toISOString() };
    const ac = new AbortController();
    controller.current = ac;
    setBusy(true);
    setError('');
    setMessages((p) => [...p, uMsg]);
    setInput('');
    setImage('');
    try {
      const r = await postJson(
        '/api/chat',
        {
          message: text,
          style,
          lang,
          imageDataUrl: image,
          history: messages
            .filter((m) => m.id !== 'welcome')
            .slice(-8)
            .map((m) => ({ role: m.role, content: m.text })),
        },
        ac.signal
      );
      if (ac.signal.aborted) return;
      if (!r?.reply || !r?.source) throw Error();
      const bMsg = {
        id: 'b_' + Date.now(),
        role: 'assistant',
        text: r.reply,
        art: r.art,
        images: Array.isArray(r.images) ? r.images.filter((x) => x && /^https?:\/\//i.test(x.url || x.src || '')) : [],
        references: Array.isArray(r.references) ? r.references.filter((x) => x && /^https?:\/\//i.test(x.url || '')) : [],
        style,
        source: r.source,
        sessionId: session,
        createdAt: new Date().toISOString(),
      };
      setMessages((p) => [...p, bMsg]);
      await db.chats.bulkAdd([uMsg, bMsg]).catch(() => {});
    } catch {
      if (!ac.signal.aborted) {
        setError(t('AI सर्वर उपलब्ध नहीं। इंटरनेट जाँचें या नीचे Google पर सीधे फ़ोटो व जानकारी देखें।', 'AI server unavailable. Check internet or use Google Photos & Search below.'));
      }
    } finally {
      if (controller.current === ac) {
        setBusy(false);
        controller.current = null;
      }
    }
  };

  const newChat = () => {
    if (busy) return;
    setSession(String(Date.now()));
    setMessages([welcomeMsg]);
    setError('');
    setImage('');
    setShowHistory(false);
  };

  const openHistory = async () => {
    if (showHistory) {
      setShowHistory(false);
      return;
    }
    const all = await db.chats.orderBy('id').reverse().toArray().catch(() => []);
    setHistory([...new Map(all.filter((m) => m.role === 'user').map((m) => [m.sessionId, m])).values()]);
    setShowHistory(true);
  };

  const pick = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 8 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(f.type)) {
      return onShowToast(t('JPG/PNG/WebP अधिकतम 8 MB', 'JPG/PNG/WebP max 8 MB'));
    }
    const r = new FileReader();
    r.onload = () => setImage(r.result);
    r.readAsDataURL(f);
    e.target.value = '';
  };

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      onShowToast(t('वॉइस उपलब्ध नहीं — लिखकर पूछें', 'Voice unsupported here — type instead'));
      return;
    }
    const rec = new SR();
    rec.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
    setListening(true);
    rec.onresult = (e) => {
      const s = e.results?.[0]?.[0]?.transcript || '';
      if (s) setInput(s);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  const toggleSpeak = (m) => {
    if (speakingId === m.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(m.id);
    speakHindi(m.text, lang, () => setSpeakingId(null));
  };

  const isFresh = messages.length <= 1;
  const lastUserQuery = messages.filter((m) => m.role === 'user').at(-1)?.text || input.trim();

  return (
    <div className="ra-chat-shell screen-in">
      {/* OFFICIAL BOTANICAL OLIVE-GREEN HEADER */}
      <header className="ra-chat-header">
        <svg style={{ position: 'absolute', left: -18, top: -16, width: 120, height: 90, opacity: 0.3, pointerEvents: 'none' }} viewBox="0 0 120 90" fill="none" aria-hidden="true">
          <path d="M4 6C44 10 72 30 92 66C52 64 22 44 4 6Z" fill="#9EE344" />
          <path d="M10 10C40 28 66 46 86 62" stroke="#2D4219" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
          <path d="M40 8C74 4 102 16 116 40C88 46 58 34 40 8Z" fill="#78BD2A" opacity="0.82" />
        </svg>
        <svg style={{ position: 'absolute', right: -14, bottom: -18, width: 112, height: 78, opacity: 0.24, pointerEvents: 'none' }} viewBox="0 0 112 78" fill="none" aria-hidden="true">
          <path d="M108 74C88 34 58 12 10 8C18 46 50 70 108 74Z" fill="#B6EC60" />
          <path d="M100 68C72 46 46 28 18 14" stroke="#2D4219" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
        </svg>

        <div className="row" style={{ gap: 9, minWidth: 0, position: 'relative', zIndex: 2 }}>
          <button
            onClick={onBack}
            className="btn-reset ra-hero-pill-btn"
            aria-label={t('पीछे जाएँ', 'Back')}
            style={{ width: 32, height: 32, padding: 0 }}
          >
            <ArrowLeft size={16} />
          </button>
          <div className="ra-bot-avatar sm" style={{ background: 'rgba(255,255,255,0.16)', border: '1px solid rgba(255,255,255,0.28)' }}>
            <RamAiBotIcon size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="row" style={{ gap: 5 }}>
              <span className="ra-chat-header-title truncate">{t('Ram AI सहायक', 'Ram AI Assistant')}</span>
              <ShieldCheck size={14} color="#C7F57A" style={{ flexShrink: 0 }} />
            </div>
            <div className="ra-chat-header-sub truncate">{t('आधिकारिक कृषि मार्गदर्शक', 'Official agriculture guide')}</div>
          </div>
        </div>

        <div className="ra-hero-controls" style={{ position: 'relative', zIndex: 2 }}>
          <button
            onClick={openHistory}
            disabled={busy}
            className="btn-reset ra-hero-pill-btn"
            aria-label={t('इतिहास', 'History')}
            title={t('इतिहास', 'History')}
          >
            <History size={16} />
          </button>
          <button
            onClick={newChat}
            className="btn-reset ra-hero-pill-btn"
            aria-label={t('नई चैट', 'New chat')}
            title={t('नई चैट', 'New chat')}
          >
            <Plus size={17} />
          </button>
        </div>
      </header>

      {/* HISTORY DRAWER */}
      {showHistory && (
        <div style={{ padding: '8px 14px 0' }}>
          <div className="ra-card stack-xs" style={{ maxHeight: 190, overflowY: 'auto' }}>
            <div className="row-between">
              <span style={{ fontSize: 13, fontWeight: 700 }}>{t('पिछली बातचीत', 'Chat History')}</span>
              <button className="btn-reset ra-icon-btn" style={{ minWidth: 26, minHeight: 26 }} onClick={() => setShowHistory(false)} aria-label={t('बंद करें', 'Close')}>
                <X size={15} />
              </button>
            </div>
            {history.length === 0 ? (
              <p className="ra-meta" style={{ margin: 0 }}>{t('अभी कोई पुरानी चैट नहीं है।', 'No saved chats yet.')}</p>
            ) : (
              history.map((m) => (
                <button
                  key={m.sessionId}
                  className="btn-reset ra-row-item"
                  style={{ fontSize: 13, textAlign: 'left' }}
                  onClick={async () => {
                    setSession(m.sessionId);
                    setMessages([welcomeMsg, ...(await db.chats.where('sessionId').equals(m.sessionId).toArray())]);
                    setShowHistory(false);
                  }}
                >
                  <span className="truncate">{m.text.slice(0, 60)}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* CHAT MESSAGES AREA */}
      <div className="ra-chat-scroll">
        {isFresh && (
          <>
            <div className="ra-chat-welcome">
              <svg style={{ position: 'absolute', right: -12, top: -12, width: 82, height: 68, opacity: 0.1, pointerEvents: 'none' }} viewBox="0 0 84 70" fill="none" aria-hidden="true">
                <path d="M80 4C42 6 12 26 4 66C42 64 72 44 80 4Z" fill="#4B632E" />
              </svg>
              <div className="ra-bot-avatar lg">
                <RamAiBotIcon size={36} />
              </div>
              <div className="row" style={{ gap: 5, background: 'var(--green-tint)', color: 'var(--primary)', borderRadius: 999, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>
                <ShieldCheck size={13} />
                <span>{t('किसानों के लिए आधिकारिक कृषि सहायक', 'Official Assistant for Farmers')}</span>
              </div>
              <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)' }}>
                {t('नमस्ते! अपनी खेती का सवाल पूछें', 'Namaste! Ask your farming question')}
              </div>
              <p className="ra-meta" style={{ maxWidth: 310, lineHeight: 1.45, margin: 0 }}>
                {t(
                  'फ़सल रोग, कीट नियंत्रण, खाद मात्रा या सरकारी योजनाओं पर सरल और सटीक जानकारी पाएँ।',
                  'Get clear guidance on crop diseases, pests, fertilizers, and government schemes.'
                )}
              </p>
              <div className="ra-chat-starter-grid">
                {STARTERS.map(({ hi, en, Icon, color, bg }) => (
                  <button
                    key={hi}
                    onClick={() => send(t(hi, en))}
                    className="btn-reset ra-chat-starter"
                    style={{ background: bg }}
                  >
                    <div className="ra-chat-starter-ico" style={{ color }}>
                      <Icon size={16} />
                    </div>
                    <span>{t(hi, en)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* QUICK CAPABILITIES CARD (Fills space purposefully with real 1-tap actions) */}
            <div className="ra-chat-cap-card">
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text)', marginBottom: 2 }}>
                {t('यहाँ आप ये भी कर सकते हैं', 'Quick ways to ask')}
              </div>
              <button onClick={() => file.current?.click()} className="btn-reset ra-chat-cap-row">
                <div className="row" style={{ gap: 10, minWidth: 0 }}>
                  <div className="ra-profile-ico" style={{ background: 'var(--sage-card)', color: 'var(--primary)' }}>
                    <Camera size={17} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.2, fontWeight: 600 }}>{t('पत्ती या फ़सल की फ़ोटो भेजें', 'Attach a leaf or crop photo')}</div>
                    <div className="ra-meta" style={{ fontSize: 11 }}>{t('रोग व कीट की पहचान के लिए', 'For symptom & pest guidance')}</div>
                  </div>
                </div>
                <ChevronRight size={16} color="var(--text-muted)" />
              </button>
              <button onClick={startVoice} className="btn-reset ra-chat-cap-row">
                <div className="row" style={{ gap: 10, minWidth: 0 }}>
                  <div className="ra-profile-ico" style={{ background: 'var(--yellow-card)', color: 'var(--warning)' }}>
                    <Mic size={17} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.2, fontWeight: 600 }}>{t('बोलकर सवाल पूछें', 'Ask by voice')}</div>
                    <div className="ra-meta" style={{ fontSize: 11 }}>{t('हिंदी या अंग्रेज़ी में आसानी से', 'In Hindi or English')}</div>
                  </div>
                </div>
                <ChevronRight size={16} color="var(--text-muted)" />
              </button>
              <div className="row" style={{ gap: 8, paddingTop: 10, borderTop: '1px solid var(--divider)', flexWrap: 'wrap' }}>
                <a
                  href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(t('गेहूँ सरसों फ़सल रोग लक्षण', 'wheat mustard crop disease symptoms'))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ra-chat-ext-btn"
                  style={{ flex: 1, justifyContent: 'center', padding: '7px 10px' }}
                >
                  <ImageIcon size={13} /> {t('Google फ़सल फ़ोटो', 'Google Photos')} <ExternalLink size={11} />
                </a>
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(t('ICAR कृषि सलाह भारत', 'ICAR crop advisory India'))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ra-chat-ext-btn"
                  style={{ flex: 1, justifyContent: 'center', padding: '7px 10px' }}
                >
                  <Search size={13} /> {t('ICAR वेब संदर्भ', 'ICAR Search')} <ExternalLink size={11} />
                </a>
              </div>
            </div>
          </>
        )}

        {messages
          .filter((m) => !(isFresh && m.id === 'welcome'))
          .map((m, idx, arr) =>
            m.role === 'user' ? (
              <div key={m.id} className="ra-chat-msg-user">
                {m.image && (
                  <img
                    src={m.image}
                    alt="Attachment"
                    style={{ maxWidth: '100%', maxHeight: 160, borderRadius: 10, display: 'block', marginBottom: 6 }}
                  />
                )}
                <div style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
              </div>
            ) : (
              <div key={m.id} className="ra-chat-msg-bot">
                <div className="row" style={{ gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
                  <div className="ra-bot-avatar sm">
                    <RamAiBotIcon size={18} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>{t('Ram AI सहायक', 'Ram AI Assistant')}</span>
                  <ShieldCheck size={13} color="var(--primary)" />
                  {m.source && <StatusBadge tone="neutral">{m.source}</StatusBadge>}
                </div>

                <div style={{ whiteSpace: 'pre-wrap' }}>
                  <AnswerText text={m.text} style={m.style} />
                </div>

                {/* Step-by-step guidance */}
                {m.style === 'diagram' && Array.isArray(m.art?.nodes) && (
                  <div className="stack-xs" style={{ marginTop: 8 }}>
                    {m.art.nodes
                      .slice(0, 12)
                      .filter((n) => typeof n === 'string')
                      .map((n, i) => (
                        <div className="ra-card mint" style={{ padding: '7px 10px', fontSize: 13 }} key={i}>
                          {i + 1}. {n.slice(0, 160)}
                        </div>
                      ))}
                  </div>
                )}

                {/* Reference photo gallery when backend returns real image URLs */}
                {Array.isArray(m.images) && m.images.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 3 }}>
                      {t('संदर्भ फ़ोटो', 'Reference Photos')}
                    </div>
                    <div className="ra-chat-img-strip">
                      {m.images.slice(0, 6).map((img, i) => (
                        <a
                          key={i}
                          href={img.sourceUrl || img.url || img.src}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ra-chat-img-card"
                        >
                          <img src={img.url || img.src} alt={img.title || 'Crop reference'} loading="lazy" />
                          <div className="ra-chat-img-cap truncate">{img.title || img.source || t('फ़ोटो देखें', 'View photo')}</div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Verified source links when returned */}
                {Array.isArray(m.references) && m.references.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {m.references.slice(0, 4).map((ref, i) => (
                      <a key={i} href={ref.url} target="_blank" rel="noopener noreferrer" className="ra-chat-ext-btn">
                        <ExternalLink size={11} /> <span className="truncate">{ref.title || ref.source || t('स्रोत', 'Source')}</span>
                      </a>
                    ))}
                  </div>
                )}

                {/* One-tap Google Photo & Web search for this exact answer */}
                {(() => {
                  const q = getQueryForMessage(arr, idx);
                  return (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      <a
                        href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ra-chat-ext-btn"
                      >
                        <ImageIcon size={12} /> {t('Google फ़ोटो देखें', 'Google Photos')}
                      </a>
                      <a
                        href={`https://www.google.com/search?q=${encodeURIComponent(q)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ra-chat-ext-btn"
                      >
                        <Search size={12} /> {t('Google जानकारी', 'Google Search')}
                      </a>
                    </div>
                  );
                })()}

                <div
                  className="row-between"
                  style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid var(--divider)', flexWrap: 'wrap', gap: 6 }}
                >
                  <div className="row" style={{ gap: 6 }}>
                    <AudioControls
                      speaking={speakingId === m.id}
                      onToggle={() => toggleSpeak(m)}
                      labelListen={t('सुनें', 'Listen')}
                      labelStop={t('रोकें', 'Stop')}
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard
                          ?.writeText(m.text)
                          .then(() => onShowToast(t('कॉपी हुआ', 'Copied')))
                          .catch(() => onShowToast(t('कॉपी नहीं हुई', 'Copy failed')));
                      }}
                      className="btn-reset ra-icon-btn"
                      style={{ minWidth: 28, minHeight: 28 }}
                      aria-label="Copy"
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(m.text)}`, '_blank')}
                      className="btn-reset ra-icon-btn"
                      style={{ minWidth: 28, minHeight: 28 }}
                      aria-label="Share"
                    >
                      <Share2 size={14} />
                    </button>
                  </div>
                  {m.id !== 'welcome' && m.id === arr.at(-1)?.id && (
                    <button
                      disabled={busy}
                      className="btn-reset ra-chip"
                      style={{ padding: '4px 9px', fontSize: 11.5 }}
                      onClick={() => {
                        const last = arr.filter((x) => x.role === 'user').at(-1);
                        if (last) setInput(last.text);
                      }}
                    >
                      <RotateCcw size={12} /> {t('फिर पूछें', 'Ask again')}
                    </button>
                  )}
                </div>
              </div>
            )
          )}

        {busy && (
          <div className="ra-chat-msg-bot" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <div className="ra-bot-avatar sm">
              <RamAiBotIcon size={17} />
            </div>
            <div className="ra-typing-dots" aria-label={t('उत्तर तैयार हो रहा है', 'Preparing answer')}>
              <span />
              <span />
              <span />
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="stack-xs"
            style={{
              background: 'var(--error-bg)',
              color: 'var(--error)',
              borderRadius: 12,
              padding: '10px 12px',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            <div>{error}</div>
            {lastUserQuery && (
              <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                <a
                  href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(lastUserQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ra-chat-ext-btn"
                >
                  <ImageIcon size={12} /> {t('Google फ़ोटो खोलें', 'Open Google Photos')}
                </a>
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(lastUserQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ra-chat-ext-btn"
                >
                  <Search size={12} /> {t('Google पर खोजें', 'Search Google')}
                </a>
              </div>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* CLEAN OFFICIAL ANSWER FORMAT PILLS (No Sketch/Handwriting) */}
      <div className="ra-chat-style-strip" role="group" aria-label={t('उत्तर प्रारूप', 'Answer format')}>
        {STYLES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`ra-chat-style-pill ${style === s.id ? 'active' : ''}`}
            onClick={() => setStyle(s.id)}
          >
            {t(s.hi, s.en)}
          </button>
        ))}
      </div>

      {/* IMAGE ATTACHMENT PREVIEW */}
      {image && (
        <div style={{ padding: '4px 14px 2px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ position: 'relative', display: 'inline-flex' }}>
            <img src={image} alt="Selected" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }} />
            <button
              type="button"
              onClick={() => setImage('')}
              aria-label={t('फोटो हटाएँ', 'Remove photo')}
              className="btn-reset"
              style={{
                position: 'absolute',
                top: -5,
                right: -5,
                width: 20,
                height: 20,
                borderRadius: 999,
                background: 'var(--error)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={12} />
            </button>
          </div>
          <span className="ra-meta">{t('फ़ोटो जाँच के लिए तैयार', 'Photo ready for analysis')}</span>
        </div>
      )}

      {/* FIXED ROUNDED COMPOSER */}
      <div className="ra-chat-composer-wrap">
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} />
        <div className="ra-chat-composer">
          <button
            type="button"
            onClick={() => file.current?.click()}
            className="btn-reset ra-icon-btn"
            style={{ minWidth: 34, minHeight: 34, color: 'var(--text-2)' }}
            aria-label={t('फोटो जोड़ें', 'Attach photo')}
          >
            <Paperclip size={18} />
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder={t('फ़सल, रोग या योजना के बारे में पूछें...', 'Ask about crops, pests or schemes...')}
          />
          <button
            type="button"
            onClick={startVoice}
            className="btn-reset ra-icon-btn"
            style={{
              minWidth: 34,
              minHeight: 34,
              borderRadius: 999,
              background: listening ? 'var(--error)' : 'transparent',
              color: listening ? '#fff' : 'var(--text-2)',
            }}
            aria-label={t('बोलकर पूछें', 'Voice input')}
          >
            <Mic size={17} />
          </button>
          {busy ? (
            <button
              type="button"
              onClick={() => controller.current?.abort()}
              className="btn-reset ra-chat-send"
              style={{ background: 'var(--error)' }}
              aria-label={t('रोकें', 'Stop')}
            >
              <Square size={14} />
            </button>
          ) : (
            <button
              type="button"
              disabled={!input.trim() && !image}
              onClick={() => send()}
              className="btn-reset ra-chat-send"
              aria-label={t('भेजें', 'Send')}
            >
              <Send size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
