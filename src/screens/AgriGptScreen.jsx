import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Mic, Send, Copy, Share2, Plus, Image as ImageIcon, Square, RefreshCw, X, Sparkles } from 'lucide-react';
import { AppHeader, AudioControls, StatusBadge } from '../components/ui/UiKit';
import { chatAiApi, getBackendUrl, speakHindi, stopSpeaking } from '../services/api';
import { db, searchOfflineFaq } from '../db/offlineDb';

const STYLES = [
  { id: 'auto', hi: 'ऑटो', en: 'Auto' },
  { id: 'text', hi: 'सामान्य', en: 'Text' },
  { id: 'handwriting', hi: 'नोट्स', en: 'Handwriting' },
  { id: 'sketch', hi: 'स्केच', en: 'Sketch' },
  { id: 'diagram', hi: 'डायग्राम', en: 'Diagram' },
  { id: 'table', hi: 'टेबल', en: 'Table' },
];

const QUICK = [
  'गेहूँ में पीला रतुआ इलाज व डायग्राम?',
  'जीवामृत बनाने की विधि व मात्रा?',
  'PM-KISAN व PMFBY पात्रता और दस्तावेज़?',
  'सरसों में माहू कीट का जैविक उपाय?',
];

function MermaidBlock({ chart }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let mounted = true;
    setFailed(false);
    import('mermaid')
      .then((m) => {
        if (!mounted || !ref.current) return;
        m.default.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict' });
        const id = 'mmd_' + Math.random().toString(36).slice(2, 9);
        return m.default.render(id, chart).then(({ svg }) => {
          if (mounted && ref.current) ref.current.innerHTML = svg;
        });
      })
      .catch(() => { if (mounted) setFailed(true); });
    return () => { mounted = false; };
  }, [chart]);
  if (failed) {
    return <pre style={{ overflowX: 'auto', background: 'var(--surface-2)', padding: 10, borderRadius: 10, fontSize: 12, margin: '6px 0' }}>{chart}</pre>;
  }
  return <div ref={ref} style={{ overflowX: 'auto', background: 'var(--surface-2)', padding: 10, borderRadius: 10, margin: '6px 0' }} />;
}

export default function AgriGptScreen({ lang, locationName = '', initialQuestion = '', onBack, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const hasBackend = !!getBackendUrl();
  const welcomeMsg = {
    id: 'welcome',
    role: 'assistant',
    text: hasBackend
      ? t(
          'नमस्ते! मैं **Ram Agro AI** हूँ — NVIDIA NIM, सरकारी योजनाओं और ICAR ज्ञानकोश (RAG) से जुड़ा कृषि सहायक। आप **टेक्स्ट, डायग्राम, टेबल या फ़ोटो** भेजकर सवाल पूछ सकते हैं।',
          'Namaste! I am **Ram Agro AI**, connected to NVIDIA NIM & ICAR/Govt RAG knowledge. Ask with **Text, Diagram, Table, or Photo**.'
        )
      : t(
          'नमस्ते! मैं **Ram Agro AI** हूँ (अभी **ऑफ़लाइन ICAR/KCC ज्ञानकोश** मोड में)। लाइव NVIDIA NIM उत्तर के लिए एडमिन सर्वर कॉन्फ़िगर करें, या अभी खेती के आम सवाल पूछें।',
          'Namaste! I am **Ram Agro AI** (currently in **Offline ICAR/KCC FAQ** mode). Configure a backend server for live NVIDIA NIM replies, or ask common farming questions now.'
        ),
    source: hasBackend ? 'NVIDIA NIM + RAG' : 'Offline ICAR / KCC FAQ',
  };

  const [messages, setMessages] = useState([welcomeMsg]);
  const [input, setInput] = useState(initialQuestion);
  const [answerStyle, setAnswerStyle] = useState('auto');
  const [photo, setPhoto] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const abortRef = useRef(null);
  const fileRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    db.chats.orderBy('id').toArray().then((saved) => {
      if (saved?.length) setMessages([welcomeMsg, ...saved.slice(-20)]);
    }).catch(() => {});
    return () => {
      stopSpeaking();
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  const send = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if ((!text && !photo) || loading) return;
    const promptText = text || t('इस फसल फ़ोटो का विश्लेषण करें।', 'Please analyze this crop photo.');
    const uMsg = { id: 'u_' + Date.now(), role: 'user', text: promptText, photoUrl: photo, createdAt: new Date().toISOString() };
    setMessages((prev) => [...prev, uMsg]);
    setInput('');
    const attachedPhoto = photo;
    setPhoto('');
    setLoading(true);

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    let replyText = '';
    let source = 'ICAR / KCC Offline RAG';
    let citations = [];

    try {
      const res = await chatAiApi({
        message: promptText,
        imageDataUrl: attachedPhoto,
        answerStyle,
        lang,
        location: locationName,
        signal: ctrl.signal,
      });
      if (res?.ok && res.reply) {
        replyText = res.reply;
        source = res.source || 'NVIDIA NIM';
        citations = res.citations || [];
      } else {
        citations = res?.citations || [];
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        setLoading(false);
        return;
      }
    }

    if (!replyText) {
      const matches = await searchOfflineFaq(promptText);
      replyText = matches.length
        ? matches.map((m) => `### ${m.crop} — ${m.topic}\n${m.answer}`).join('\n\n')
        : t(
            'लाइव NVIDIA NIM सर्वर उपलब्ध नहीं है और ऑफ़लाइन ज्ञानकोश में सटीक मिलान नहीं मिला।\n• Kisan Call Centre टोल-फ़्री **1800-180-1551** पर कॉल करें।\n• या **HD स्कैनर** से पत्ती की जाँच करें।',
            'Live NVIDIA NIM backend is not connected and no exact offline FAQ matched.\n• Call Kisan Call Centre (**1800-180-1551**).\n• Or use the **HD Scanner**.'
          );
      source = 'ICAR / KCC Offline FAQ';
    }

    setLoading(false);
    const bMsg = {
      id: 'b_' + Date.now(),
      role: 'assistant',
      text: replyText,
      source,
      citations,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, bMsg]);
    db.chats.bulkAdd([
      { sessionId: 'default', role: 'user', text: uMsg.text, createdAt: uMsg.createdAt },
      { sessionId: 'default', role: 'assistant', text: bMsg.text, createdAt: bMsg.createdAt },
    ]).catch(() => {});
  };

  const stopResponse = () => {
    abortRef.current?.abort();
    setLoading(false);
    onShowToast?.(t('उत्तर रोका गया', 'Response stopped'));
  };

  const regenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) send(lastUser.text);
  };

  const newChat = async () => {
    await db.chats.clear().catch(() => {});
    setMessages([welcomeMsg]);
    onShowToast?.(t('नई चैट शुरू हुई', 'Started new chat'));
  };

  const onPhotoPicked = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result);
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { onShowToast?.(t('वॉइस उपलब्ध नहीं — लिखकर पूछें', 'Voice unsupported — type instead')); return; }
    const rec = new SR();
    rec.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
    setListening(true);
    rec.onresult = (e) => { const s = e.results?.[0]?.[0]?.transcript || ''; if (s) setInput(s); };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  const toggleSpeak = (m) => {
    if (speakingId === m.id) { stopSpeaking(); setSpeakingId(null); return; }
    setSpeakingId(m.id);
    speakHindi(m.text.replace(/[#*`]/g, ''), lang, () => setSpeakingId(null));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100dvh - var(--nav-h) - env(safe-area-inset-bottom, 0px))', minHeight: 480, padding: '0 14px' }} className="screen-in">
      <AppHeader
        title={t('Ram Agro AI सलाहकार', 'Ram Agro AI Assistant')}
        onBack={onBack}
        right={
          <button onClick={newChat} className="btn-reset ra-icon-btn" aria-label="New chat" title={t('नई चैट', 'New chat')}>
            <Plus size={20} />
          </button>
        }
      />

      {/* Answer Styles Bar */}
      <div className="ra-chips" style={{ marginBottom: 6 }}>
        {STYLES.map((s) => (
          <button key={s.id} onClick={() => setAnswerStyle(s.id)} className={`btn-reset ra-chip ${answerStyle === s.id ? 'active' : ''}`} style={{ borderRadius: 999, padding: '5px 10px', fontSize: 11.5 }}>
            <Sparkles size={11} /> {t(s.hi, s.en)}
          </button>
        ))}
      </div>

      {/* Quick Prompts */}
      <div className="ra-chips" style={{ marginBottom: 8 }}>
        {QUICK.map((q) => (
          <button key={q} onClick={() => send(q)} className="btn-reset ra-chip" style={{ fontSize: 11.5 }}>{q}</button>
        ))}
      </div>

      {/* Chat Messages */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 12 }}>
        {messages.map((m) => (
          <div key={m.id} className={m.role === 'user' ? 'ra-bubble-user' : 'ra-bubble-bot'}>
            {m.photoUrl && <img src={m.photoUrl} alt="Uploaded" style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 8, marginBottom: 6 }} />}
            <div style={answerStyle === 'handwriting' && m.role === 'assistant' ? { fontStyle: 'italic', lineHeight: 1.65 } : answerStyle === 'sketch' && m.role === 'assistant' ? { fontFamily: 'monospace', fontSize: 12.5 } : undefined}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ className, children }) {
                    const txt = String(children).replace(/\n$/, '');
                    const match = /language-(\w+)/.exec(className || '');
                    if (match?.[1] === 'mermaid') {
                      return <MermaidBlock chart={txt} />;
                    }
                    return <code className={className} style={{ background: 'var(--surface-2)', padding: '2px 5px', borderRadius: 4, fontSize: 12.5 }}>{children}</code>;
                  },
                }}
              >
                {m.text}
              </ReactMarkdown>
            </div>

            {m.citations?.length > 0 && (
              <div className="stack-xs" style={{ marginTop: 8, paddingTop: 6, borderTop: '1px dashed var(--divider)' }}>
                <span className="ra-meta" style={{ fontWeight: 600 }}>{t('स्रोत संदर्भ (Citations):', 'Sources:')}</span>
                {m.citations.map((c, idx) => (
                  <div key={idx} className="ra-meta" style={{ fontSize: 11 }}>• <strong>{c.title}</strong>: {c.snippet}</div>
                ))}
              </div>
            )}

            {m.role === 'assistant' && (
              <div className="row-between" style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid var(--divider)', flexWrap: 'wrap', gap: 6 }}>
                <div className="row" style={{ gap: 4 }}>
                  <AudioControls speaking={speakingId === m.id} onToggle={() => toggleSpeak(m)} labelListen={t('सुनें', 'Listen')} labelStop={t('रोकें', 'Stop')} />
                  <button onClick={() => { navigator.clipboard?.writeText(m.text).catch(() => {}); onShowToast?.(t('कॉपी हुआ', 'Copied')); }} className="btn-reset ra-icon-btn" style={{ minWidth: 28, minHeight: 28 }} aria-label="Copy"><Copy size={14} /></button>
                  <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(m.text)}`, '_blank')} className="btn-reset ra-icon-btn" style={{ minWidth: 28, minHeight: 28 }} aria-label="Share"><Share2 size={14} /></button>
                  {m.id !== 'welcome' && (
                    <button onClick={regenerate} className="btn-reset ra-icon-btn" style={{ minWidth: 28, minHeight: 28 }} aria-label="Regenerate" title={t('दोबारा उत्तर', 'Regenerate')}><RefreshCw size={13} /></button>
                  )}
                </div>
                {m.source && <StatusBadge tone="neutral">{m.source}</StatusBadge>}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="ra-bubble-bot row-between">
            <span className="ra-meta">{t('AI उत्तर तैयार कर रहा है...', 'Generating response...')}</span>
            <button onClick={stopResponse} className="btn-reset ra-chip" style={{ color: 'var(--error)' }}><Square size={11} /> {t('रोकें', 'Stop')}</button>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {photo && (
        <div className="row" style={{ gap: 8, padding: '6px 0' }}>
          <img src={photo} alt="Preview" style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover' }} />
          <button onClick={() => setPhoto('')} className="btn-reset ra-meta row" style={{ gap: 4 }}><X size={14} /> {t('हटाएँ', 'Remove')}</button>
        </div>
      )}

      {/* Composer */}
      <div className="row" style={{ padding: '8px 0 12px', gap: 6, borderTop: '1px solid var(--divider)' }}>
        <button onClick={() => fileRef.current?.click()} className="btn-reset ra-icon-btn" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }} aria-label="Attach photo">
          <ImageIcon size={18} />
        </button>
        <button onClick={startVoice} className="btn-reset ra-icon-btn" style={{ background: listening ? 'var(--error)' : 'var(--surface-2)', color: listening ? '#fff' : 'var(--text)', border: '1px solid var(--border)' }} aria-label="Voice">
          <Mic size={18} />
        </button>
        <input
          className="ra-input"
          style={{ borderRadius: 999, padding: '10px 14px' }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder={t('खेती से जुड़ा सवाल पूछें...', 'Ask farming question...')}
        />
        <button onClick={() => send()} disabled={loading} className="btn-reset" style={{ width: 42, height: 42, borderRadius: 999, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }} aria-label="Send">
          <Send size={17} />
        </button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onPhotoPicked} />
    </div>
  );
}
