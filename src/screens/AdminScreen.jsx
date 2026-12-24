import React, { useEffect, useState } from 'react';
import { Shield, Lock, LogOut, Plus, Trash2, AlertCircle, Activity } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { AppHeader, PrimaryButton, StatusBadge } from '../components/ui/UiKit';
import { adminFetch, apiPath, getAdminToken, setAdminToken, getBackendUrl, setBackendUrl } from '../services/api';

export default function AdminScreen({ lang, onBack, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [token, setToken] = useState(() => getAdminToken());
  const [backendUrl, setBackendInput] = useState(() => getBackendUrl());
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [overview, setOverview] = useState(null);
  const [schemes, setSchemes] = useState([]);
  const [products, setProducts] = useState([]);
  const [newScheme, setNewScheme] = useState({ name: '', benefit: '', url: '' });
  const [newProd, setNewProd] = useState({ name: '', brand: '', price: '' });
  const [loading, setLoading] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [ov, sc, pr] = await Promise.all([
        adminFetch('/api/admin/overview'),
        fetch(apiPath('/api/schemes')).then((r) => r.json()).catch(() => ({ items: [] })),
        fetch(apiPath('/api/marketplace')).then((r) => r.json()).catch(() => ({ items: [] })),
      ]);
      if (ov?.ok) {
        setOverview(ov);
        setSchemes(sc.items || []);
        setProducts(pr.items || []);
      } else {
        setAdminToken('');
        setToken('');
      }
    } catch {
      onShowToast?.(t('सर्वर से कनेक्ट नहीं हो सका', 'Cannot reach backend server'));
    }
    setLoading(false);
  };

  useEffect(() => {
    if (token) loadDashboard();
  }, [token]);

  const login = async (e) => {
    e.preventDefault();
    setBackendUrl(backendUrl);
    if (!getBackendUrl()) {
      onShowToast?.(t('पहले Backend URL दर्ज करें', 'Enter Backend URL first'));
      return;
    }
    try {
      const res = await fetch(apiPath('/api/admin/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      }).then((r) => r.json());
      if (res?.ok && res.token) {
        setAdminToken(res.token);
        setToken(res.token);
        setPassword('');
        onShowToast?.(t('एडमिन लॉगिन सफल', 'Admin authenticated'));
      } else {
        onShowToast?.(res?.error || t('गलत विवरण', 'Invalid credentials'));
      }
    } catch {
      onShowToast?.(t('लॉगिन विफल — सर्वर जाँचें', 'Login failed — check server'));
    }
  };

  const logout = () => {
    setAdminToken('');
    setToken('');
    setOverview(null);
  };

  const addScheme = async () => {
    if (!newScheme.name || !newScheme.url) return;
    const res = await adminFetch('/api/admin/schemes', { method: 'POST', body: JSON.stringify(newScheme) });
    if (res?.ok) { setSchemes(res.items || []); setNewScheme({ name: '', benefit: '', url: '' }); onShowToast?.(t('योजना जोड़ी गई', 'Scheme added')); }
  };

  const delScheme = async (id) => {
    const res = await adminFetch(`/api/admin/schemes/${id}`, { method: 'DELETE' });
    if (res?.ok) setSchemes(res.items || []);
  };

  const addProduct = async () => {
    if (!newProd.name || !newProd.price) return;
    const res = await adminFetch('/api/admin/products', { method: 'POST', body: JSON.stringify({ ...newProd, price: Number(newProd.price), mrp: Number(newProd.price), category: 'organic' }) });
    if (res?.ok) { setProducts(res.items || []); setNewProd({ name: '', brand: '', price: '' }); onShowToast?.(t('उत्पाद जोड़ा गया', 'Product added')); }
  };

  const delProduct = async (id) => {
    const res = await adminFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res?.ok) setProducts(res.items || []);
  };

  if (!token) {
    return (
      <div className="stack screen-in">
        <AppHeader title={t('एडमिन लॉगिन', 'Admin Dashboard Login')} onBack={onBack} />
        <form onSubmit={login} className="ra-card stack-sm">
          <div className="row" style={{ gap: 8 }}>
            <Lock size={18} color="var(--primary)" />
            <span className="ra-card-title">{t('सर्वर-सत्यापित एडमिन प्रवेश', 'Server-Authenticated Admin Access')}</span>
          </div>
          <div>
            <label className="ra-label">Backend Server URL</label>
            <input className="ra-input" placeholder="https://your-server.example.com" value={backendUrl} onChange={(e) => setBackendInput(e.target.value)} />
          </div>
          <div>
            <label className="ra-label">{t('यूज़रनेम', 'Username')}</label>
            <input className="ra-input" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          <div>
            <label className="ra-label">{t('पासवर्ड', 'Password')}</label>
            <input type="password" className="ra-input" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <PrimaryButton type="submit">{t('सुरक्षित लॉगिन करें', 'Sign In')}</PrimaryButton>
          <div className="ra-meta">{t('API Key केवल सर्वर .env में सुरक्षित रहती है — ऐप में कोई पासवर्ड या Key नहीं रखी जाती।', 'API keys remain server-side in .env; no secrets are stored in frontend code.')}</div>
        </form>
      </div>
    );
  }

  const s = overview?.stats || {};
  const chartData = [
    { name: 'Users', count: s.uniqueUsers || 0 },
    { name: 'Scans', count: s.totalScans || 0 },
    { name: 'AI Chats', count: s.totalChats || 0 },
    { name: 'AI OK', count: s.aiSuccessCount || 0 },
  ];

  return (
    <div className="stack screen-in">
      <AppHeader
        title={t('एडमिन डैशबोर्ड', 'Admin Dashboard')}
        onBack={onBack}
        right={<button onClick={logout} className="btn-reset ra-icon-btn" aria-label="Logout"><LogOut size={18} color="var(--error)" /></button>}
      />

      {loading && <div className="ra-meta">{t('लोड हो रहा है...', 'Loading live stats...')}</div>}

      <div className="grid-2">
        <div className="ra-card mint"><div className="ra-meta">{t('अद्वितीय उपयोगकर्ता', 'Unique Users')}</div><div style={{ fontSize: 22, fontWeight: 700 }}>{s.uniqueUsers ?? 0}</div></div>
        <div className="ra-card sky"><div className="ra-meta">{t('कुल स्कैन / AI चैट', 'Scans / AI Chats')}</div><div style={{ fontSize: 22, fontWeight: 700 }}>{s.totalScans ?? 0} / {s.totalChats ?? 0}</div></div>
      </div>

      {/* Live Recharts Stats */}
      <section className="ra-card stack-xs">
        <div className="row" style={{ gap: 6 }}><Activity size={16} color="var(--primary)" /><span className="ra-card-title">{t('लाइव उपयोग आँकड़े', 'Live Server Usage')}</span></div>
        <div style={{ width: '100%', height: 160 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#176B45" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* API Status */}
      <section className="ra-card stack-xs">
        <div className="row" style={{ gap: 6 }}><Shield size={16} color="var(--primary)" /><span className="ra-card-title">API & Database Status</span></div>
        <div className="ra-row-item"><span>MongoDB</span><StatusBadge tone={overview?.apiStatus?.mongo === 'connected' ? 'success' : 'warning'}>{overview?.apiStatus?.mongo || '—'}</StatusBadge></div>
        <div className="ra-row-item"><span>NVIDIA NIM</span><StatusBadge tone={overview?.apiStatus?.nvidiaNim === 'configured' ? 'success' : 'warning'}>{overview?.apiStatus?.nvidiaNim || '—'}</StatusBadge></div>
        <div className="ra-row-item"><span>AGMARKNET</span><StatusBadge tone={overview?.apiStatus?.agmarknet === 'configured' ? 'success' : 'warning'}>{overview?.apiStatus?.agmarknet || '—'}</StatusBadge></div>
      </section>

      {/* Scheme Management */}
      <section className="ra-card stack-xs">
        <div className="ra-card-title">{t('सरकारी योजना प्रबंधन', 'Manage Govt Schemes')} ({schemes.length})</div>
        <input className="ra-input" placeholder={t('योजना का नाम', 'Scheme name')} value={newScheme.name} onChange={(e) => setNewScheme({ ...newScheme, name: e.target.value })} />
        <div className="grid-2">
          <input className="ra-input" placeholder={t('लाभ', 'Benefit')} value={newScheme.benefit} onChange={(e) => setNewScheme({ ...newScheme, benefit: e.target.value })} />
          <input className="ra-input" placeholder="https://..." value={newScheme.url} onChange={(e) => setNewScheme({ ...newScheme, url: e.target.value })} />
        </div>
        <PrimaryButton compact onClick={addScheme}><Plus size={15} /> {t('जोड़ें', 'Add Scheme')}</PrimaryButton>
        {schemes.slice(0, 4).map((sc) => (
          <div key={sc.id} className="ra-row-item">
            <span className="truncate">{sc.name}</span>
            <button onClick={() => delScheme(sc.id)} className="btn-reset" style={{ color: 'var(--error)' }}><Trash2 size={14} /></button>
          </div>
        ))}
      </section>

      {/* Product Management */}
      <section className="ra-card stack-xs">
        <div className="ra-card-title">{t('उत्पाद प्रबंधन', 'Manage Products')} ({products.length})</div>
        <div className="grid-2">
          <input className="ra-input" placeholder={t('उत्पाद नाम', 'Product name')} value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} />
          <input className="ra-input" type="number" placeholder="₹ Price" value={newProd.price} onChange={(e) => setNewProd({ ...newProd, price: e.target.value })} />
        </div>
        <PrimaryButton compact onClick={addProduct}><Plus size={15} /> {t('उत्पाद जोड़ें', 'Add Product')}</PrimaryButton>
        {products.slice(0, 5).map((pr) => (
          <div key={pr.id} className="ra-row-item">
            <span className="truncate">{pr.name} · ₹{pr.price}</span>
            <button onClick={() => delProduct(pr.id)} className="btn-reset" style={{ color: 'var(--error)' }} aria-label="Delete product"><Trash2 size={14} /></button>
          </div>
        ))}
      </section>

      {/* Farmer Feedback */}
      <section className="ra-card stack-xs">
        <div className="ra-card-title">{t('किसान सुझाव / फीडबैक', 'Farmer Feedback')} ({(overview?.feedback || []).length})</div>
        {(overview?.feedback || []).length === 0 ? (
          <div className="ra-meta">{t('अभी कोई फीडबैक नहीं', 'No feedback submitted yet')}</div>
        ) : (
          overview.feedback.slice(0, 6).map((fb) => (
            <div key={fb.id} className="ra-meta"><strong>{fb.name}:</strong> {fb.message}</div>
          ))
        )}
      </section>

      {/* Error Logs */}
      <section className="ra-card stack-xs">
        <div className="row" style={{ gap: 6 }}><AlertCircle size={15} color="var(--warning)" /><span className="ra-card-title">{t('एरर लॉग्स', 'Error Logs')} ({(overview?.errors || []).length})</span></div>
        {(overview?.errors || []).length === 0 ? (
          <div className="ra-meta">{t('कोई सर्वर एरर नहीं', 'No server errors logged')}</div>
        ) : (
          overview.errors.slice(0, 6).map((er) => (
            <div key={er.id} className="ra-meta">[{er.scope}] {er.message}</div>
          ))
        )}
      </section>
    </div>
  );
}
