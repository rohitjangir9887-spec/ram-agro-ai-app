import React, { useEffect, useState } from 'react';
import {
  Trash2,
  Share2,
  FileText,
  MapPin,
  Calculator,
  QrCode,
  ScanLine,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { AppHeader, SearchBar, StatusBadge, ConfirmDialog, EmptyState } from '../components/ui/UiKit';
import { NaturalLeafSvg, WheatIcon } from '../components/AgriIcons';
import { db } from '../db/offlineDb';

const SEV_META = {
  low: { hi: 'हल्का', en: 'Low', tone: 'info' },
  moderate: { hi: 'मध्यम', en: 'Moderate', tone: 'warning' },
  high: { hi: 'गंभीर', en: 'High', tone: 'error' },
  treated: { hi: 'ठीक', en: 'Treated', tone: 'success' },
  unknown: { hi: 'अनिश्चित', en: 'Uncertain', tone: 'warning' },
};
export default function ReportsScreen({ lang, reports, onOpenReport, onDeleteReport, onScan, onShowToast }) {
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

  const tabItems = [
    { id: 'reports', hi: 'रिपोर्ट', en: 'Scans', Icon: ScanLine, count: (reports || []).length },
    { id: 'farms', hi: 'Plot QR', en: 'Plot QR', Icon: MapPin, count: plots.length },
    { id: 'calcs', hi: 'गणना', en: 'Calcs', Icon: Calculator, count: calcs.length },
    { id: 'tokens', hi: 'टोकन', en: 'Tokens', Icon: QrCode, count: tokens.length },
  ];

  return (
    <div className="stack-sm screen-in">
      <AppHeader
        title={t('सेव रिपोर्ट व इतिहास', 'Reports & History')}
        right={
          <StatusBadge tone="success">
            <span className="row" style={{ gap: 4 }}>
              <CheckCircle2 size={12} /> {t('ऑफ़लाइन', 'Offline')}
            </span>
          </StatusBadge>
        }
      />

      {/* Rounded Pill Tab Bar with Icons */}
      <div
        role="tablist"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: 6,
          background: 'var(--surface-2)',
          padding: 4,
          borderRadius: 999,
          border: '1px solid var(--divider)',
        }}
      >
        {tabItems.map(({ id, hi, en, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className="btn-reset"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                padding: '8px 6px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: active ? 700 : 500,
                background: active ? 'var(--primary)' : 'transparent',
                color: active ? '#FFFFFF' : 'var(--text-2)',
                boxShadow: active ? '0 2px 6px rgba(0, 135, 90, 0.25)' : 'none',
                minWidth: 0,
              }}
            >
              <Icon size={14} style={{ flexShrink: 0 }} />
              <span className="truncate">{t(hi, en)}</span>
            </button>
          );
        })}
      </div>

      {tab === 'reports' && (
        <div className="stack-sm">
          <SearchBar value={q} onChange={setQ} placeholder={t('फ़सल या समस्या खोजें...', 'Search crop or issue...')} />

          {/* Rounded Filter Pills with Icons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {[
              { k: 'all', hi: 'सभी', en: 'All', Icon: FileText },
              { k: 'low', hi: 'हल्का', en: 'Low', Icon: Sparkles },
              { k: 'moderate', hi: 'मध्यम', en: 'Mod', Icon: ShieldAlert },
              { k: 'high', hi: 'गंभीर', en: 'High', Icon: ShieldAlert },
              { k: 'treated', hi: 'ठीक', en: 'Treated', Icon: CheckCircle2 },
            ].map(({ k, hi, en, Icon }) => (
              <button
                key={k}
                onClick={() => setSev(k)}
                className={`btn-reset ra-chip ${sev === k ? 'active' : ''}`}
                style={{ borderRadius: 999, padding: '6px 10px', fontSize: 12 }}
              >
                <Icon size={13} />
                <span>{t(hi, en)}</span>
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="stack"><EmptyState icon={<FileText size={24} />} title={t('कोई रिपोर्ट नहीं मिली', 'No reports found')} /><button className="ra-btn primary" onClick={onScan}>{t('पहला स्कैन करें','Start scan')}</button></div>
          ) : (
            <div className="stack-xs">
              {filtered.map((r) => {
                const sevInfo = SEV_META[r.severity] || SEV_META.unknown;
                return (
                  <div
                    key={r.id}
                    className="ra-card row"
                    style={{ gap: 10, padding: 12, borderRadius: 16 }}
                  >
                    <button
                      onClick={() => onOpenReport(r)}
                      className="btn-reset row"
                      style={{ flex: 1, minWidth: 0, textAlign: 'left', gap: 10 }}
                    >
                      <div
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: 14,
                          overflow: 'hidden',
                          background: 'var(--green-tint)',
                          color: 'var(--primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          border: '1px solid var(--divider)',
                        }}
                      >
                        {r.imageUrl ? (
                          <img src={r.imageUrl} alt={r.diseaseName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <NaturalLeafSvg />
                        )}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 600 }} className="truncate">
                          {r.diseaseName}
                        </div>
                        <div className="ra-meta truncate" style={{ marginTop: 1 }}>
                          {r.crop} · {r.location}
                        </div>
                        <div className="row" style={{ gap: 6, marginTop: 4 }}>
                          <StatusBadge tone={sevInfo.tone}>{t(sevInfo.hi, sevInfo.en)}</StatusBadge>
                          <span className="ra-meta" style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                            {t('देखें', 'View')} <ChevronRight size={12} />
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="row" style={{ gap: 6, flexShrink: 0 }}>
                      <button
                        onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${r.crop}: ${r.diseaseName}`)}`, '_blank')}
                        className="btn-reset"
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 99,
                          background: 'var(--surface-2)',
                          color: 'var(--primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        aria-label="Share"
                      >
                        <Share2 size={15} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(r.id)}
                        className="btn-reset"
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 99,
                          background: 'var(--error-bg)',
                          color: 'var(--error)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        aria-label="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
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
              <div key={p.id} className="ra-card row-between" style={{ borderRadius: 16 }}>
                <div className="row" style={{ gap: 10 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 99, background: 'var(--green-tint)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <MapPin size={19} />
                  </div>
                  <div>
                    <div className="ra-card-title">{p.plotCode}</div>
                    <div className="ra-meta tabular">{p.areaBigha} बीघा · {p.areaAcre} एकड़</div>
                  </div>
                </div>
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
              <div key={c.id} className="ra-card row-between" style={{ borderRadius: 16 }}>
                <div className="row" style={{ gap: 10 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 99, background: 'var(--sky-card)', color: 'var(--info)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <WheatIcon size={19} />
                  </div>
                  <div>
                    <div className="ra-card-title">{c.crop} ({c.area} {c.unitLabel})</div>
                    <div className="ra-meta tabular">Urea {c.ureaKg}kg · DAP {c.dapKg}kg · MOP {c.mopKg}kg</div>
                  </div>
                </div>
                <StatusBadge tone="info">NPK</StatusBadge>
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
              <div key={tk.id} className="ra-card row-between" style={{ borderRadius: 16 }}>
                <div className="row" style={{ gap: 10 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 99, background: 'var(--yellow-card)', color: 'var(--warning)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <QrCode size={19} />
                  </div>
                  <div>
                    <div className="ra-card-title tabular">{tk.tokenCode}</div>
                    <div className="ra-meta">{tk.fertilizerName} × {tk.bags}</div>
                  </div>
                </div>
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
