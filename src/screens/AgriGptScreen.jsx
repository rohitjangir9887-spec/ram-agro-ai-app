import React, { useEffect, useRef, useState } from 'react';
import { Mic, Send, Copy, Share2, Plus } from 'lucide-react';
import { AppHeader, AudioControls, StatusBadge } from '../components/ui/UiKit';
import { speakHindi, stopSpeaking } from '../services/api';
import { db, searchOfflineFaq } from '../db/offlineDb';

const QUICK = [
  'गेहूँ में पीला रतुआ इलाज?',
  'सरसों में माहू कीट दवा?',
  'यूरिया पहली सिंचाई?',
  'आज स्प्रे का सही समय?',
  'मुफ़्त मिट्टी जाँच व योजना?',
];

export default function AgriGptScreen({ lang, initialQuestion = '', onBack, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const welcomeMsg = {
    id: 'welcome',
    role: 'assistant',
    text: t(
      'नमस्ते! यह ₹0 ऑफ़लाइन प्रमाणित KCC / ICAR ज्ञानकोश है। बिना इंटरनेट के फ़सल, रोग, खाद, मौसम और सरकारी योजनाओं के जवाब खोजें।\n(यह लाइव क्लाउड AI नहीं है — प्रमाणित ऑफ़लाइन FAQ उत्तर देता है।)',
      'Hello! This is the ₹0 offline certified KCC/ICAR FAQ knowledge base. Search crop, disease, fertilizer, weather, and scheme guidance offline.\n(Clearly labeled offline FAQ — not pretending to be a live cloud LLM.)'
    ),
    source: 'ICAR / KCC Offline FAQ',
  };

  const [messages, setMessages] = useState([welcomeMsg]);
  const [input, setInput] = useState(initialQuestion);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    db.chats.orderBy('id').toArray().then((saved) => {
      if (saved?.length) setMessages([welcomeMsg, ...saved.slice(-20)]);
    }).catch(() => {});
    return () => stopSpeaking();
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (override) => {
    const text = (override ?? input).trim();
    if (!text) return;
    const uMsg = { id: 'u_' + Date.now(), role: 'user', text, createdAt: new Date().toISOString() };
    setMessages((prev) => [...prev, uMsg]);
    setInput('');

    const matches = await searchOfflineFaq(text);
    const replyText = matches.length
      ? matches.map((m) => `${m.crop} — ${m.topic}\n${m.answer}`).join('\n\n')
      : t(
          'इस प्रश्न का प्रमाणित ऑफ़लाइन उत्तर ज्ञानकोश में नहीं मिला।\n• Kisan Call Centre टोल-फ़्री 1800-180-1551 पर कॉल करें।\n• या "समुदाय" में सवाल पोस्ट करें।',
          'No certified offline FAQ matched this query.\n• Call Kisan Call Centre (toll-free 1800-180-1551).\n• Or ask in the Community tab.'
        );
    const bMsg = {
      id: 'b_' + Date.now(),
      role: 'assistant',
      text: replyText,
      source: matches.length ? 'ICAR / KCC ऑफ़लाइन ज्ञानकोश' : 'KCC मार्गदर्शन',
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, bMsg]);
    db.chats.bulkAdd([
      { sessionId: 'default', role: 'user', text: uMsg.text, createdAt: uMsg.createdAt },
      { sessionId: 'default', role: 'assistant', text: bMsg.text, createdAt: bMsg.createdAt },
    ]).catch(() => {});
  };

  const newChat = async () => {
    await db.chats.clear().catch(() => {});
    setMessages([welcomeMsg]);
    onShowToast(t('नई चैट शुरू हुई', 'Started new chat'));
  };

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { onShowToast(t('वॉइस उपलब्ध नहीं — लिखकर पूछें', 'Voice unsupported here — type instead')); return; }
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
    speakHindi(m.text, lang, () => setSpeakingId(null));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100dvh - 64px)', minHeight: 520, padding: '0 14px' }} className="screen-in">
      <AppHeader
        title={t('AgriGPT (ऑफ़लाइन FAQ)', 'AgriGPT (Offline FAQ)')}
        onBack={onBack}
        right={
          <button onClick={newChat} className="btn-reset ra-icon-btn" aria-label="New chat" title={t('नई चैट', 'New chat')}>
            <Plus size={20} />
          </button>
        }
      />

      <div className="ra-chips" style={{ marginBottom: 8 }}>
        {QUICK.map((q) => (
          <button key={q} onClick={() => send(q)} className="btn-reset ra-chip">{q}</button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 12 }}>
        {messages.map((m) => (
          <div key={m.id} className={m.role === 'user' ? 'ra-bubble-user' : 'ra-bubble-bot'}>
            <div>{m.text}</div>
            {m.role === 'assistant' && (
              <div className="row-between" style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid var(--divider)', flexWrap: 'wrap', gap: 6 }}>
                <div className="row" style={{ gap: 6 }}>
                  <AudioControls speaking={speakingId === m.id} onToggle={() => toggleSpeak(m)} labelListen={t('सुनें', 'Listen')} labelStop={t('रोकें', 'Stop')} />
                  <button onClick={() => { navigator.clipboard?.writeText(m.text).catch(() => {}); onShowToast(t('कॉपी हुआ', 'Copied')); }} className="btn-reset ra-icon-btn" style={{ minWidth: 28, minHeight: 28 }} aria-label="Copy"><Copy size={14} /></button>
                  <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(m.text)}`, '_blank')} className="btn-reset ra-icon-btn" style={{ minWidth: 28, minHeight: 28 }} aria-label="Share"><Share2 size={14} /></button>
                </div>
                {m.source && <StatusBadge tone="neutral">{m.source}</StatusBadge>}
              </div>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="row" style={{ padding: '8px 0 12px', gap: 7, borderTop: '1px solid var(--divider)' }}>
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
        <button onClick={() => send()} className="btn-reset" style={{ width: 42, height: 42, borderRadius: 999, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }} aria-label="Send">
          <Send size={17} />
        </button>
      </div>
    </div>
  );
}
