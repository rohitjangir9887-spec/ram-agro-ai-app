import React, { useEffect, useState } from 'react';
import { Trash2, Share2, FileText, MapPin, Calculator, QrCode } from 'lucide-react';
import { AppHeader, SearchBar, StatusBadge, ConfirmDialog, EmptyState } from '../components/ui/UiKit';
import { db } from '../db/offlineDb';

export default function ReportsScreen({ lang, reports, onOpenReport, onDeleteReport, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [tab, setTab] = useState('reports');
  const [q, setQ] = useState('');
  const [sev, setSev] = useState('all');
  const [plots, setPlots] = useState([]);
  const [calcs, setCalcs] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    db.plots.orderBy('id').reverse().toArray().then(setPlots).catch(() => {});
    db.calculations.orderBy('id').reverse().toArray().then(setCalcs).catch(() => {});
    db.tokens.orderBy('id').reverse().toArray().then(setTokens).catch(() => {});
  }, []);

  const filtered = (reports || []).filter((r) => {
    const okS = sev === 'all' || r.severity === sev;
    const okQ = !q.trim() || `${r.diseaseName} ${r.crop} ${r.location}`.toLowerCase().includes(q.toLowerCase());
    return okS && okQ;
  });

  const confirmDelete = () => {
    if (!deleteTarget) return;
    onDeleteReport?.(deleteTarget);
    setDeleteTarget(null);
    onShowToast?.(t('रिपोर्ट हटाई गई', 'Report deleted'));
  };

  return (
    <div className="stack-sm screen-in">
      <AppHeader title={t('सेव रिपोर्ट व इतिहास', 'Reports & History')} right={<StatusBadge tone="success">{t('ऑफ़लाइन', 'Offline')}</StatusBadge>} />

      <div className="ra-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'reports'} className={`ra-tab ${tab === 'reports' ? 'active' : ''}`} onClick={() => setTab('reports')}>{t('रिपोर्ट', 'Scans')}</button>
        <button role="tab" aria-selected={tab === 'farms'} className={`ra-tab ${tab === 'farms' ? 'active' : ''}`} onClick={() => setTab('farms')}>Plot QR</button>
        <button role="tab" aria-selected={tab === 'calcs'} className={`ra-tab ${tab === 'calcs' ? 'active' : ''}`} onClick={() => setTab('calcs')}>{t('गणना', 'Calcs')}</button>
        <button role="tab" aria-selected={tab === 'tokens'} className={`ra-tab ${tab === 'tokens' ? 'active' : ''}`} onClick={() => setTab('tokens')}>{t('टोकन', 'Tokens')}</button>
      </div>

      {tab === 'reports' && (
        <div className="stack-sm">
          <SearchBar value={q} onChange={setQ} placeholder={t('फ़सल या समस्या खोजें...', 'Search crop or issue...')} />
          <div className="ra-chips">
            {[['all', 'सभी', 'All'], ['low', 'हल्का', 'Low'], ['moderate', 'मध्यम', 'Mod'], ['high', 'गंभीर', 'High'], ['treated', 'ठीक', 'Treated']].map(([k, hi, en]) => (
              <button key={k} onClick={() => setSev(k)} className={`btn-reset ra-chip ${sev === k ? 'active' : ''}`}>{t(hi, en)}</button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={<FileText size={24} />} title={t('कोई रिपोर्ट नहीं मिली', 'No reports found')} />
          ) : (
            <div className="stack-xs">
              {filtered.map((r) => (
                <div key={r.id} className="ra-card row" style={{ gap: 10, padding: 12 }}>
                  <button onClick={() => onOpenReport(r)} className="btn-reset row" style={{ flex: 1, minWidth: 0, textAlign: 'left', gap: 10 }}>
                    <div style={{ width: 46, height: 46, borderRadius: 12, overflow: 'hidden', background: 'var(--sage-card)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {r.imageUrl ? <img src={r.imageUrl} alt={r.diseaseName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <FileText size={20} />}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }} className="truncate">{r.diseaseName}</div>
                      <div className="ra-meta">{r.crop} · {r.location}</div>
                    </div>
                  </button>
                  <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${r.crop}: ${r.diseaseName}`)}`, '_blank')} className="btn-reset ra-icon-btn" style={{ minWidth: 32, minHeight: 32 }} aria-label="Share"><Share2 size={15} /></button>
                  <button onClick={() => setDeleteTarget(r.id)} className="btn-reset ra-icon-btn" style={{ minWidth: 32, minHeight: 32, color: 'var(--error)' }} aria-label="Delete"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'farms' && (
        plots.length === 0 ? (
          <EmptyState icon={<MapPin size={24} />} title={t('कोई Plot QR नहीं सहेजा गया', 'No Plot QR saved yet')} desc={t('लाइव मैप में खेत मापकर Plot QR सेव करें।', 'Measure a farm on Live Map to save Plot QR.')} />
        ) : (
          <div className="stack-xs">
            {plots.map((p) => (
              <div key={p.id} className="ra-card row-between">
                <div><div className="ra-card-title">{p.plotCode}</div><div className="ra-meta tabular">{p.areaBigha} बीघा · {p.areaAcre} एकड़</div></div>
                <StatusBadge tone="success">Offline QR</StatusBadge>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'calcs' && (
        calcs.length === 0 ? (
          <EmptyState icon={<Calculator size={24} />} title={t('कोई सहेजी गई गणना नहीं', 'No saved calculations')} />
        ) : (
          <div className="stack-xs">
            {calcs.map((c) => (
              <div key={c.id} className="ra-card row-between">
                <div><div className="ra-card-title">{c.crop} ({c.area} {c.unitLabel})</div><div className="ra-meta tabular">Urea {c.ureaKg}kg · DAP {c.dapKg}kg · MOP {c.mopKg}kg</div></div>
                <StatusBadge tone="neutral">NPK</StatusBadge>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'tokens' && (
        tokens.length === 0 ? (
          <EmptyState icon={<QrCode size={24} />} title={t('कोई स्थानीय टोकन नहीं', 'No local tokens yet')} />
        ) : (
          <div className="stack-xs">
            {tokens.map((tk) => (
              <div key={tk.id} className="ra-card row-between">
                <div><div className="ra-card-title tabular">{tk.tokenCode}</div><div className="ra-meta">{tk.fertilizerName} × {tk.bags}</div></div>
                <StatusBadge tone="warning">{t('स्थानीय', 'Local')}</StatusBadge>
              </div>
            ))}
          </div>
        )
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title={t('रिपोर्ट हटाएँ?', 'Delete report?')}
        message={t('यह रिपोर्ट आपके फ़ोन से हट जाएगी।', 'This report will be removed from local storage.')}
        confirmLabel={t('हटाएँ', 'Delete')}
        cancelLabel={t('रद्द करें', 'Cancel')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
