import React, { useEffect, useRef, useState } from 'react';
import { IconBack, IconMic, IconSpeaker } from '../components/Icons';
import { speakHindi, stopSpeaking } from '../services/api';
import { searchOfflineFaq } from '../db/offlineDb';

const QUICK_PROMPTS = [
  'गेहूँ में पीला रतुआ इलाज?',
  'सरसों में माहू कीट दवा?',
  'यूरिया पहली सिंचाई?',
  'आज स्प्रे का सही समय?',
  'मुफ़्त मिट्टी जाँच व योजना?',
];

export default function AgriGptScreen({ lang, initialQuestion = '', onBack, onShowToast }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        lang === 'en'
          ? 'Namaste! This is the ₹0 Offline Certified KCC/ICAR FAQ Assistant. It works with zero internet and zero paid API fees.\n(Note: NVIDIA hosted API is reserved for dev/testing only.)'
          : 'राम-राम! यह **₹0 ऑफ़लाइन KCC / ICAR प्रमाणित सलाहकार** है। यह बिना इंटरनेट और बिना किसी पेड API के तुरंत सटीक जवाब देता है।\n*(नोट: NVIDIA hosted API केवल dev/test के लिए रखी गई है।)*',
      source: 'ICAR / KCC ऑफ़लाइन ज्ञानकोश',
    },
  ]);
  const [input, setInput] = useState(initialQuestion);
  const [listening, setListening] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  useEffect(() => () => stopSpeaking(), []);

  const send = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text) return;
    setMessages((prev) => [...prev, { id: 'u_' + Date.now(), role: 'user', text }]);
    setInput('');

    const matches = await searchOfflineFaq(text);
    let replyText = '';
    let src = 'ICAR / KCC ऑफ़लाइन ज्ञानकोश';
    if (matches.length > 0) {
      replyText = matches
        .map((m) => `📌 ${m.crop} — ${m.topic}\n${m.answer}`)
        .join('\n\n');
    } else {
      replyText =
        'इस सवाल का प्रमाणित ऑफ़लाइन जवाब अभी ज्ञानकोश में नहीं मिला।\n• सटीक सलाह के लिए Kisan Call Centre (1800-180-1551, टोल-फ़्री) पर कॉल करें।\n• या नीचे **समुदाय** टैब में किसान भाइयों से पूछें।';
      src = 'KCC टोल-फ़्री मार्गदर्शन';
    }
    setMessages((prev) => [...prev, { id: 'b_' + Date.now(), role: 'assistant', text: replyText, source: src }]);
  };

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      onShowToast?.(lang === 'hi' ? 'इस ब्राउज़र में वॉइस उपलब्ध नहीं — लिखकर पूछें' : 'Voice input unsupported here — type instead');
      return;
    }
    const rec = new SR();
    rec.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
    setListening(true);
    rec.onresult = (e) => {
      const spoken = e.results?.[0]?.[0]?.transcript || '';
      if (spoken) setInput(spoken);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100dvh - 88px)', minHeight: 540 }} className="screen-in">
      <div className="page-top" style={{ padding: '14px 15px 6px', marginBottom: 4 }}>
        <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
        <div style={{ textAlign: 'center' }}>
          <h2 className="page-title">📚 {lang === 'hi' ? 'प्रमाणित कृषि सलाह (FAQ)' : 'Certified Agri FAQ'}</h2>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#0D9488' }}>₹0 ऑफ़लाइन · KCC / ICAR ज्ञानकोश</div>
        </div>
        <div style={{ width: 36 }} />
      </div>

      <div className="chip-row" style={{ padding: '4px 15px 8px' }}>
        {QUICK_PROMPTS.map((q) => (
          <button key={q} onClick={() => send(q)} className="chip" style={{ fontSize: 11.5 }}>{q}</button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 15px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.map((m) => (
          <div key={m.id} className={m.role === 'user' ? 'bubble-user' : 'bubble-bot'}>
            <div>{m.text.replace(/\*\*/g, '')}</div>
            {m.role === 'assistant' && (
              <div className="row-between" style={{ marginTop: 7, gap: 8 }}>
                <button
                  onClick={() => speakHindi(m.text.replace(/\*\*/g, ''), lang)}
                  className="spring-btn"
                  style={{ background: '#ECFDF3', color: '#15803D', padding: '3px 9px', borderRadius: 99, fontSize: 11, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <IconSpeaker size={13} /> {lang === 'hi' ? 'सुनें' : 'Listen'}
                </button>
                <span style={{ fontSize: 9.5, color: '#64748B', fontWeight: 700 }}>{m.source}</span>
              </div>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div style={{ padding: '8px 15px 14px', display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={startVoice} className="spring-btn icon-circle-btn" style={{ width: 44, height: 44, background: listening ? '#EF4444' : '#E0F2FE', color: listening ? '#fff' : '#0369A1', flexShrink: 0 }} aria-label="Voice input">
          <IconMic size={19} />
        </button>
        <input className="input-field" style={{ borderRadius: 99 }} placeholder={lang === 'hi' ? 'फ़सल, रोग या खाद पूछें...' : 'Search crop FAQ...'} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
        <button onClick={() => send()} className="spring-btn" style={{ width: 44, height: 44, borderRadius: 99, background: '#16924A', color: '#fff', fontSize: 18, fontWeight: 800, flexShrink: 0 }}>➤</button>
      </div>
    </div>
  );
}
