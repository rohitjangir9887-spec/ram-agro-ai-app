import React, { useState } from 'react';
import { postJson } from '../services/api';

export default function CommunityScreen({ lang, farmerName, locationName, posts, setPosts, onShowToast }) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [crop, setCrop] = useState('गेहूँ');
  const [body, setBody] = useState('');
  const [replyText, setReplyText] = useState({});

  const submitPost = async () => {
    if (!title.trim()) return;
    const payload = { author: farmerName, village: locationName, crop, title: title.trim(), body: body.trim() };
    const res = await postJson('/api/community', payload);
    const created = res?.item || { ...payload, id: 'c_' + Date.now(), likes: 0, replies: [], createdAt: new Date().toISOString() };
    setPosts((prev) => [created, ...prev]);
    setTitle(''); setBody(''); setShowForm(false);
    onShowToast(lang === 'hi' ? 'आपका सवाल समुदाय में जुड़ गया ✓' : 'Post shared!');
  };

  const likePost = async (id) => {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, likes: (p.likes || 0) + 1 } : p)));
    await postJson(`/api/community/${id}/like`, {});
  };

  const addReply = async (id) => {
    const txt = (replyText[id] || '').trim();
    if (!txt) return;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, replies: [...(p.replies || []), { id: 'r_' + Date.now(), author: farmerName, text: txt }] } : p
      )
    );
    setReplyText((prev) => ({ ...prev, [id]: '' }));
    await postJson(`/api/community/${id}/reply`, { author: farmerName, text: txt });
  };

  return (
    <div className="stack screen-in">
      <div className="row-between">
        <h2 style={{ fontSize: 21, fontWeight: 800, color: '#0F172A' }}>{lang === 'hi' ? 'किसान समुदाय' : 'Community'}</h2>
        <button onClick={() => setShowForm((v) => !v)} className="spring-btn" style={{ background: '#16924A', color: '#fff', padding: '8px 14px', borderRadius: 99, fontSize: 12.5, fontWeight: 800 }}>
          {showForm ? (lang === 'hi' ? 'बंद करें' : 'Close') : (lang === 'hi' ? '+ सवाल पूछें' : '+ Ask')}
        </button>
      </div>

      {showForm && (
        <div className="card stack-sm screen-in">
          <select className="select-field" value={crop} onChange={(e) => setCrop(e.target.value)}>
            <option>गेहूँ</option><option>सरसों</option><option>टमाटर</option><option>प्याज़</option><option>धान</option><option>कपास</option>
          </select>
          <input className="input-field" placeholder={lang === 'hi' ? 'अपना सवाल लिखें...' : 'Write your question...'} value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="textarea-field" rows={2} placeholder={lang === 'hi' ? 'पूरी जानकारी (वैकल्पिक)...' : 'Details (optional)...'} value={body} onChange={(e) => setBody(e.target.value)} />
          <button onClick={submitPost} className="spring-btn btn-primary" style={{ height: 44 }}>{lang === 'hi' ? 'पोस्ट करें' : 'Post Question'}</button>
        </div>
      )}

      <div className="stack-sm">
        {(posts || []).map((p) => (
          <div key={p.id} className="card stack-sm">
            <div className="row-between">
              <div className="row" style={{ gap: 8 }}>
                <div style={{ width: 34, height: 34, borderRadius: 99, background: '#DCFCE7', color: '#15803D', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                  {(p.author || 'क')[0]}
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>{p.author}</div>
                  <div style={{ fontSize: 10.5, color: '#64748B', fontWeight: 600 }}>{p.village}</div>
                </div>
              </div>
              <span className="badge treated">{p.crop}</span>
            </div>

            <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A', lineHeight: 1.4 }}>{p.title}</div>
            {p.body && <p style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>{p.body}</p>}

            <div className="row" style={{ gap: 14, paddingTop: 4 }}>
              <button onClick={() => likePost(p.id)} className="spring-btn" style={{ background: '#F1F5F9', padding: '5px 12px', borderRadius: 99, fontSize: 12, fontWeight: 800, color: '#15803D' }}>
                👍 {p.likes || 0}
              </button>
              <span style={{ fontSize: 12, color: '#64748B', fontWeight: 700 }}>💬 {(p.replies || []).length} {lang === 'hi' ? 'जवाब' : 'replies'}</span>
            </div>

            {(p.replies || []).map((r, i) => (
              <div key={r.id || i} style={{ background: '#F8FAFC', borderRadius: 14, padding: '8px 11px', fontSize: 12.5, color: '#334155' }}>
                <b style={{ color: '#14532D' }}>{r.author}:</b> {r.text}
              </div>
            ))}

            <div className="row" style={{ gap: 6 }}>
              <input
                className="input-field"
                style={{ padding: '8px 12px', fontSize: 12.5, borderRadius: 99 }}
                placeholder={lang === 'hi' ? 'मदद या जवाब लिखें...' : 'Write a reply...'}
                value={replyText[p.id] || ''}
                onChange={(e) => setReplyText((prev) => ({ ...prev, [p.id]: e.target.value }))}
              />
              <button onClick={() => addReply(p.id)} className="spring-btn" style={{ background: '#16924A', color: '#fff', padding: '8px 13px', borderRadius: 99, fontWeight: 800, fontSize: 12 }}>
                ➤
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
