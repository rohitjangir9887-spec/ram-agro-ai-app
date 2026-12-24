import React, { useEffect, useRef, useState } from 'react';
import { Mic, Send, Copy, Share2, Plus, Paperclip, Square, History } from 'lucide-react';
import { AppHeader, AudioControls, StatusBadge } from '../components/ui/UiKit';
import { speakHindi, stopSpeaking, postJson } from '../services/api';
import { db } from '../db/offlineDb';

function AnswerText({text,style}) {
 const rows=String(text||'').split('\n').filter(r=>r.trim().startsWith('|')).map(r=>r.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim()));
 if(style==='table'&&rows.length>=3&&rows[1].every(c=>/^:?-+:?$/.test(c)))return <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse'}}><thead><tr>{rows[0].map((c,i)=><th key={i} style={{border:'1px solid var(--divider)',padding:6}}>{c}</th>)}</tr></thead><tbody>{rows.slice(2).map((r,i)=><tr key={i}>{r.map((c,j)=><td key={j} style={{border:'1px solid var(--divider)',padding:6}}>{c}</td>)}</tr>)}</tbody></table><p>{String(text).split('\n').filter(r=>!r.trim().startsWith('|')).join('\n')}</p></div>;
 return <>{text}</>;
}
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
      'नमस्ते! खेती, फसल, प्राकृतिक कृषि और सरकारी योजनाओं पर सवाल पूछें। AI के लिए सर्वर कनेक्शन आवश्यक है।',
      'Ask about crops, farming and government schemes. AI requires a configured server.'
    ),
    source: 'Ram Agro AI',
  };

  const [messages, setMessages] = useState([welcomeMsg]);
  const [input, setInput] = useState(initialQuestion);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const endRef = useRef(null);
  const controller=useRef(null),file=useRef(null);const [busy,setBusy]=useState(false),[style,setStyle]=useState('auto'),[image,setImage]=useState(''),[error,setError]=useState(''),[session,setSession]=useState(()=>String(Date.now())),[history,setHistory]=useState([]);

  useEffect(() => {
    db.chats.orderBy('id').toArray().then((saved) => {
      if (saved?.length){const last=saved.at(-1).sessionId;setSession(last||'default');setMessages([welcomeMsg,...saved.filter(m=>m.sessionId===last).slice(-40)]);}
    }).catch(() => {});
    return () => {stopSpeaking();controller.current?.abort()};
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (override) => {
    const text=(override??input).trim()|| (image?t("इस फोटो का विश्लेषण करें","Analyze this photo"):"");if((!text&&!image)||busy)return;
    const uMsg={id:'u_'+Date.now(),role:'user',text,image,sessionId:session,createdAt:new Date().toISOString()};
    const ac=new AbortController();controller.current=ac;setBusy(true);setError('');setMessages(p=>[...p,uMsg]);setInput('');setImage('');
    try{
      const r=await postJson('/api/chat',{message:text,style,lang,imageDataUrl:image,history:messages.filter(m=>m.id!=='welcome').slice(-8).map(m=>({role:m.role,content:m.text}))},ac.signal);
      if(ac.signal.aborted)return;
      if(!r?.reply||!r?.source)throw Error();
      const bMsg={id:'b_'+Date.now(),role:'assistant',text:r.reply,art:r.art,style,source:r.source,sessionId:session,createdAt:new Date().toISOString()};
      setMessages(p=>[...p,bMsg]);await db.chats.bulkAdd([uMsg,bMsg]).catch(()=>{});
    }catch{if(!ac.signal.aborted)setError(t('AI उपलब्ध नहीं। सर्वर और इंटरनेट जाँचें।','AI unavailable. Check server and internet.'))}
    finally{if(controller.current===ac){setBusy(false);controller.current=null;}}
  };
  const newChat=()=>{if(busy)return;setSession(String(Date.now()));setMessages([welcomeMsg]);setError('');setImage('');setHistory([]);};
  const showHistory=async()=>{const all=await db.chats.orderBy('id').reverse().toArray();setHistory([...new Map(all.filter(m=>m.role==='user').map(m=>[m.sessionId,m])).values()]);};
  const pick=e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>8*1024*1024||!/^image\/(jpeg|png|webp)$/.test(f.type))return onShowToast('JPG/PNG/WebP max 8 MB');const r=new FileReader();r.onload=()=>setImage(r.result);r.readAsDataURL(f);e.target.value='';};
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
        title={t('Ram Agro AI सलाहकार', 'Ram Agro AI Assistant')}
        onBack={onBack}
        right={
          <div className="row"><button onClick={showHistory} disabled={busy} className="btn-reset ra-icon-btn" aria-label="History"><History size={20}/></button><button onClick={newChat} className="btn-reset ra-icon-btn" aria-label="New chat" title={t('नई चैट', 'New chat')}>
            <Plus size={20} />
          </button></div>
        }
      />

      {history.length>0&&<div className="ra-card stack-xs">{history.map(m=><button key={m.sessionId} className="btn-reset ra-row-item" onClick={async()=>{setSession(m.sessionId);setMessages([welcomeMsg,...await db.chats.where("sessionId").equals(m.sessionId).toArray()]);setHistory([]);}}>{m.text.slice(0,65)}</button>)}</div>}
      <div className="ra-chips" style={{ marginBottom: 8 }}>
        {QUICK.map((q) => (
          <button key={q} onClick={() => send(q)} className="btn-reset ra-chip">{q}</button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 12 }}>
        {messages.map((m) => (
          <div key={m.id} className={m.role === 'user' ? 'ra-bubble-user' : 'ra-bubble-bot'}>
            <div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontFamily:m.style==="handwriting"?"Kalam, cursive":undefined}}>{m.image&&<img src={m.image} alt="Attachment" style={{maxWidth:"100%",maxHeight:140,borderRadius:8}}/>}<AnswerText text={m.text} style={m.style}/></div>{m.style==="diagram"&&Array.isArray(m.art?.nodes)&&<div className="stack-xs">{m.art.nodes.slice(0,12).filter(n=>typeof n==="string").map((n,i)=><div className="ra-card mint" key={i}>{i>0?"↓ ":""}{n.slice(0,160)}</div>)}</div>}{m.style==="sketch"&&Array.isArray(m.art?.lines)&&<svg viewBox="0 0 320 240" style={{background:"#fff",width:"100%",borderRadius:8}}>{m.art.lines.slice(0,150).filter(l=>Array.isArray(l)&&l.length===4&&l.every(Number.isFinite)).map((l,i)=><line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke="#17211B" strokeWidth="1.5"/>)}</svg>}
            {m.role === 'assistant' && (
              <div className="row-between" style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid var(--divider)', flexWrap: 'wrap', gap: 6 }}>
                <div className="row" style={{ gap: 6 }}>
                  <AudioControls speaking={speakingId === m.id} onToggle={() => toggleSpeak(m)} labelListen={t('सुनें', 'Listen')} labelStop={t('रोकें', 'Stop')} />
                  <button onClick={() => { navigator.clipboard?.writeText(m.text).then(()=>onShowToast(t('कॉपी हुआ','Copied'))).catch(()=>onShowToast(t('कॉपी नहीं हुई','Copy failed'))); }} className="btn-reset ra-icon-btn" style={{ minWidth: 28, minHeight: 28 }} aria-label="Copy"><Copy size={14} /></button>
                  <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(m.text)}`, '_blank')} className="btn-reset ra-icon-btn" style={{ minWidth: 28, minHeight: 28 }} aria-label="Share"><Share2 size={14} /></button>
                </div>
                {m.id!=="welcome"&&m.id===messages.at(-1)?.id&&<button disabled={busy} className="btn-reset ra-chip" onClick={()=>{const last=messages.filter(x=>x.role==="user").at(-1);if(last)setInput(last.text)}}>{t("फिर पूछें","Ask again")}</button>}{m.source && <StatusBadge tone="neutral">{m.source}</StatusBadge>}
              </div>
            )}
          </div>
        ))}
        {busy&&<p>{t("उत्तर तैयार हो रहा है…","Preparing answer…")}</p>}{error&&<p role="alert">{error}</p>}<div ref={endRef} />
      </div>

      <div className="row"><select aria-label="Answer style" className="ra-select" value={style} onChange={e=>setStyle(e.target.value)}>{["auto","normal","handwriting","sketch","diagram","table"].map(x=><option key={x}>{x}</option>)}</select>{image&&<button onClick={()=>setImage("")}>{t("फोटो हटाएँ","Remove photo")}</button>}{busy?<button className="btn-reset ra-icon-btn" onClick={()=>controller.current?.abort()} aria-label="Stop"><Square size={18}/></button>:<button className="btn-reset ra-icon-btn" onClick={()=>file.current.click()} aria-label="Photo"><Paperclip size={18}/></button>}</div><input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick}/>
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
        <button disabled={busy||(!input.trim()&&!image)} onClick={() => send()} className="btn-reset" style={{ width: 42, height: 42, borderRadius: 999, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }} aria-label="Send">
          <Send size={17} />
        </button>
      </div>
    </div>
  );
}
