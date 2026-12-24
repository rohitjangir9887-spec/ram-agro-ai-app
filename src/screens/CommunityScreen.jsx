import React, { useRef, useState } from 'react';
import { Plus, Send, Copy, Bookmark, Flag, AlertCircle, ThumbsUp, Camera, X } from 'lucide-react';
import { AppHeader, SearchBar, StatusBadge, PrimaryButton, EmptyState } from '../components/ui/UiKit';
import { postJson } from '../services/api';

const CROPS = ['सभी', 'गेहूँ', 'सरसों', 'टमाटर', 'प्याज़', 'धान', 'कपास'];

export default function CommunityScreen({ lang, farmerName, locationName, posts, setPosts, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [showForm, setShowForm] = useState(false);
  const [cropFilter, setCropFilter] = useState('सभी');
  const [q, setQ] = useState('');
  const [title, setTitle] = useState('');
  const [crop, setCrop] = useState('गेहूँ');
  const [body, setBody] = useState('');
  const [photo, setPhoto] = useState('');
  const [replyText, setReplyText] = useState({});
  const [likes, setLikes] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ram_agro_post_likes') || '{}'); } catch { return {}; }
  });
  const fileRef = useRef(null);

  const filtered = (posts || []).filter((p) => {
    const okC = cropFilter === 'सभी' || p.crop === cropFilter;
    const okQ = !q.trim() || `${p.title} ${p.body || ''} ${p.crop}`.toLowerCase().includes(q.toLowerCase());
    return okC && okQ;
  });

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const submitPost = async () => {
    if (!title.trim()) return;
    const payload = {
      author: farmerName || (lang === 'en' ? 'Farmer' : 'किसान'),
      village: locationName,
      crop,
      title: title.trim(),
      body: body.trim(),
      photoUrl: photo || '',
    };
    const res = await postJson('/api/community', payload);
    const created = res?.item || { ...payload, id: 'c_' + Date.now(), replies: [], createdAt: new Date().toISOString() };
    setPosts((prev) => [created, ...prev]);
    setTitle(''); setBody(''); setPhoto(''); setShowForm(false);
    onShowToast(t('आपका प्रश्न सेव हो गया', 'Question posted'));
  };

  const toggleLike = (id) => {
    setLikes((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      localStorage.setItem('ram_agro_post_likes', JSON.stringify(next));
      return next;
    });
  };

  const addReply = async (id) => {
    const txt = (replyText[id] || '').trim();
    if (!txt) return;
    setPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, replies: [...(p.replies || []), { id: 'r_' + Date.now(), author: farmerName || t('किसान', 'Farmer'), text: txt }] } : p))
    );
    setReplyText((prev) => ({ ...prev, [id]: '' }));
    await postJson(`/api/community/${id}/reply`, { author: farmerName, text: txt });
  };

  const copyText = (txt) => {
    navigator.clipboard?.writeText(txt).catch(() => {});
    onShowToast(t('कॉपी किया गया', 'Copied'));
  };

  return (
    <div className="stack-sm screen-in">
      <AppHeader
        title={t('किसान समुदाय', 'Farmer Community')}
        right={
          <button onClick={() => setShowForm((v) => !v)} className="btn-reset ra-icon-btn" aria-label="New question">
            <Plus size={22} />
          </button>
        }
      />

      <div className="ra-card sand row" style={{ padding: '9px 12px', alignItems: 'flex-start' }}>
        <AlertCircle size={15} color="var(--text-2)" style={{ flexShrink: 0, marginTop: 2 }} />
        <span className="ra-meta">
          {t('जब सर्वर जुड़ा न हो, तो पोस्ट व पसंद आपके फ़ोन में स्थानीय रूप से सहेजे जाते हैं।', 'Without a connected backend, posts and likes are stored locally on this device.')}
        </span>
      </div>

      <SearchBar value={q} onChange={setQ} placeholder={t('सवाल या फ़सल खोजें...', 'Search posts...')} />

      <div className="ra-chips">
        {CROPS.map((c) => (
          <button key={c} onClick={() => setCropFilter(c)} className={`btn-reset ra-chip ${cropFilter === c ? 'active' : ''}`}>
            {c}
          </button>
        ))}
      </div>

      {showForm && (
        <section className="ra-card mint stack-sm">
          <div className="ra-card-title">{t('नया सवाल पूछें', 'Ask a Question')}</div>
          <select className="ra-select" value={crop} onChange={(e) => setCrop(e.target.value)}>
            {CROPS.slice(1).map((c) => <option key={c}>{c}</option>)}
          </select>
          <input className="ra-input" placeholder={t('अपना सवाल लिखें...', 'Question title...')} value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="ra-textarea" rows={2} placeholder={t('अतिरिक्त जानकारी (वैकल्पिक)', 'Details (optional)')} value={body} onChange={(e) => setBody(e.target.value)} />

          {photo && (
            <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', maxHeight: 150 }}>
              <img src={photo} alt="Preview" style={{ width: '100%', height: 140, objectFit: 'cover' }} />
              <button onClick={() => setPhoto('')} className="btn-reset" style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(0,0,0,0.65)', color: '#fff', borderRadius: 99, padding: 4 }} aria-label="Remove photo">
                <X size={14} />
              </button>
            </div>
          )}

          <div className="row" style={{ gap: 8 }}>
            <button onClick={() => fileRef.current?.click()} className="btn-reset ra-btn outline compact" style={{ flex: 1 }}>
              <Camera size={15} /> {t('फ़ोटो जोड़ें', 'Add Photo')}
            </button>
            <div style={{ flex: 1 }}>
              <PrimaryButton compact onClick={submitPost}>{t('पोस्ट करें', 'Post')}</PrimaryButton>
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhoto} />
        </section>
      )}

      {filtered.length === 0 ? (
        <EmptyState title={t('कोई पोस्ट नहीं मिली', 'No posts found')} actionLabel={t('पहला सवाल पूछें', 'Ask Question')} onAction={() => setShowForm(true)} />
      ) : (
        <div className="stack-sm">
          {filtered.map((p) => {
            const liked = !!likes[p.id];
            return (
              <article key={p.id} className="ra-card stack-sm">
                <div className="row-between">
                  <div className="row">
                    <div style={{ width: 34, height: 34, borderRadius: 99, background: 'var(--green-tint)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>
                      {(p.author || 'क')[0]}
                    </div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{p.author}</div>
                      <div className="ra-meta" style={{ fontSize: 11 }}>{p.village}</div>
                    </div>
                  </div>
                  <StatusBadge tone="success">{p.crop}</StatusBadge>
                </div>

                <div style={{ fontSize: 14.5, fontWeight: 600, lineHeight: 1.4, userSelect: 'text' }}>{p.title}</div>
                {p.body && <p className="ra-card-sub" style={{ userSelect: 'text' }}>{p.body}</p>}
                {p.photoUrl && (
                  <img src={p.photoUrl} alt={p.crop} style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 10 }} />
                )}

                <div className="row" style={{ gap: 14, borderTop: '1px solid var(--divider)', paddingTop: 8, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => toggleLike(p.id)}
                    className="btn-reset row ra-meta"
                    style={{ gap: 4, color: liked ? 'var(--primary)' : 'var(--text-muted)', fontWeight: liked ? 600 : 400 }}
                  >
                    <ThumbsUp size={14} fill={liked ? 'currentColor' : 'none'} /> {liked ? t('उपयोगी (1)', 'Helpful (1)') : t('उपयोगी', 'Helpful')}
                  </button>
                  <button onClick={() => copyText(`${p.title}\n${p.body || ''}`)} className="btn-reset row ra-meta" style={{ gap: 4 }}>
                    <Copy size={14} /> {t('कॉपी', 'Copy')}
                  </button>
                  <button onClick={() => onShowToast(t('पोस्ट सहेजी गई', 'Post bookmarked'))} className="btn-reset row ra-meta" style={{ gap: 4 }}>
                    <Bookmark size={14} /> {t('सेव', 'Save')}
                  </button>
                  <button onClick={() => onShowToast(t('समीक्षा हेतु दर्ज किया गया', 'Reported for review'))} className="btn-reset row ra-meta" style={{ gap: 4 }}>
                    <Flag size={14} /> {t('रिपोर्ट', 'Report')}
                  </button>
                </div>

                {(p.replies || []).length > 0 && (
                  <div className="stack-xs" style={{ paddingTop: 6, borderTop: '1px dashed var(--divider)' }}>
                    {p.replies.map((r) => (
                      <div key={r.id} style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '8px 10px', fontSize: 12.5 }}>
                        <strong style={{ color: 'var(--primary)' }}>{r.author}: </strong>
                        <span style={{ color: 'var(--text-2)' }}>{r.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="row" style={{ gap: 6 }}>
                  <input
                    className="ra-input"
                    style={{ padding: '8px 10px', fontSize: 12.5 }}
                    placeholder={t('जवाब लिखें...', 'Write a reply...')}
                    value={replyText[p.id] || ''}
                    onChange={(e) => setReplyText((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === 'Enter' && addReply(p.id)}
                  />
                  <button onClick={() => addReply(p.id)} className="btn-reset ra-icon-btn" style={{ background: 'var(--green-tint)', color: 'var(--primary)' }} aria-label="Send reply">
                    <Send size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
