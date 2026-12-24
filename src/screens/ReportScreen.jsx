import React, { useEffect, useState } from 'react';
import {
  Share2,
  Bookmark,
  MessageSquare,
  Camera,
  CheckCircle2,
  AlertTriangle,
  FlaskConical,
  Leaf,
  Droplets,
  Clock,
  Calendar,
} from 'lucide-react';
import { AppHeader, AudioControls, PrimaryButton, StatusBadge } from '../components/ui/UiKit';
import { NaturalLeafSvg } from '../components/AgriIcons';
import { speakHindi, stopSpeaking } from '../services/api';

const SEV = {
  low: { hi: 'हल्का स्तर', en: 'Low', tone: 'info' },
  moderate: { hi: 'मध्यम सावधानी', en: 'Moderate', tone: 'warning' },
  high: { hi: 'गंभीर सावधानी', en: 'High', tone: 'error' },
  treated: { hi: 'उपचार हो चुका', en: 'Treated', tone: 'success' },
};

export default function ReportScreen({ lang, report, onBack, onSave, onAskGpt, onScanAgain }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [tab, setTab] = useState('organic');
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => stopSpeaking(), []);
  if (!report) return null;

  const rx = tab === 'chemical' ? report.chemical : report.organic;
  const sev = SEV[report.severity] || {hi:'पुष्टि आवश्यक',en:'Uncertain',tone:'neutral'};

  const toggleAudio = () => {
    if (speaking) { stopSpeaking(); setSpeaking(false); return; }
    const text = `${report.crop} — ${report.diseaseName}। ${rx?.name || ''} ${rx?.amount || ''} ${rx?.perUnit || ''}। ${t('पुष्टि के लिए कृषि विशेषज्ञ या लेबल देखें।', 'Verify with product label or agri expert.')}`;
    setSpeaking(true);
    speakHindi(text, lang, () => setSpeaking(false));
  };

  const shareReport = () => {
    const txt = `Ram Agro AI\n${t('फ़सल', 'Crop')}: ${report.crop}\n${t('विषय', 'Issue')}: ${report.diseaseName}\n${t('स्रोत', 'Source')}: ${report.subtitle}\n${rx?.name}: ${rx?.amount} / ${rx?.perUnit}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
  };

  return (
    <div className="stack screen-in">
      <AppHeader
        title={t('जाँच रिपोर्ट', 'Scan Report')}
        onBack={onBack}
        right={
          <>
            <button onClick={shareReport} className="btn-reset ra-icon-btn" aria-label="Share"><Share2 size={19} /></button>
            <button onClick={() => onSave(report)} className="btn-reset ra-icon-btn" aria-label="Save"><Bookmark size={19} /></button>
          </>
        }
      />

      {/* Image Banner */}
      <div style={{ position: 'relative', height: 184, borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--sage-card)' }}>
        {report.imageUrl ? (
          <img src={report.imageUrl} alt={report.diseaseName} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        ) : (
          <NaturalLeafSvg />
        )}
        <div style={{ position: 'absolute', top: 10, left: 10 }}>
          <StatusBadge tone={sev.tone}>{t(sev.hi, sev.en)}</StatusBadge>
        </div>
      </div>

      {/* Main Diagnosis Card */}
      <section className="ra-card stack-sm">
        <div className="row-between" style={{ alignItems: 'flex-start', gap: 10 }}>
          <div>
            <div className="ra-meta">{report.category==='plant'?t('पौधा पहचान','Plant identification'):t('संभावित रोग / पौधा','Possible issue / plant')} · {report.crop}{report.affectedPart ? ` · ${report.affectedPart}` : ''}</div>
            <h2 style={{ fontSize: 18.5, fontWeight: 700, marginTop: 2 }}>{report.diseaseName}</h2>
            <p className="ra-card-sub" style={{ marginTop: 3 }}>{report.subtitle}</p>{report.scientificName&&<p className="ra-meta">{report.scientificName}</p>}<p className="ra-meta">{t('मॉडल','Model')}: {report.source}</p>
          </div>
          <AudioControls speaking={speaking} onToggle={toggleAudio} labelListen={t('सुनें', 'Listen')} labelStop={t('रोकें', 'Stop')} />
        </div>

        <div className="ra-card yellow-pale" style={{ padding: '9px 12px', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <AlertTriangle size={16} color="var(--warning)" style={{ flexShrink: 0, marginTop: 2 }} />
          <span style={{ fontSize: 12, color: 'var(--warning)', lineHeight: 1.45 }}>
            {t('यह संदर्भ मार्गदर्शन है, पक्का निदान नहीं। दवा डालने से पहले लेबल या नज़दीकी KVK विशेषज्ञ से पुष्टि करें।', 'Reference guidance only, not a confirmed lab diagnosis. Verify with product label or KVK expert.')}
          </span>
        </div>
      </section>

      {/* Organic / Chemical Segmented Tabs */}
      {(report.chemical||report.organic)&&<div className="ra-seg">
        <button className={tab === 'organic' ? 'active' : ''} onClick={() => setTab('organic')}>
          <span className="row" style={{ justifyContent: 'center', gap: 5 }}><Leaf size={15} /> {t('जैविक / रोकथाम', 'Organic')}</span>
        </button>
        <button className={tab === 'chemical' ? 'active' : ''} onClick={() => setTab('chemical')}>
          <span className="row" style={{ justifyContent: 'center', gap: 5 }}><FlaskConical size={15} /> {t('रासायनिक संदर्भ', 'Chemical Ref.')}</span>
        </button>
      </div>}

      {rx && (
        <section className={`ra-card ${tab === 'organic' ? 'mint' : ''} stack-sm`}>
          <div className="row" style={{ gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 99,
                background: tab === 'organic' ? 'var(--surface)' : 'var(--sky-card)',
                color: tab === 'organic' ? 'var(--primary)' : 'var(--info)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {tab === 'organic' ? <Leaf size={18} /> : <FlaskConical size={18} />}
            </div>
            <div>
              <div className="ra-meta">{rx.type}</div>
              <div style={{ fontSize: 15.5, fontWeight: 700, marginTop: 1 }}>{rx.name}</div>
            </div>
          </div>
          <div className="grid-3" style={{ textAlign: 'center' }}>
            <div className="ra-card" style={{ padding: 10, borderRadius: 14 }}>
              <div style={{ width: 28, height: 28, borderRadius: 99, background: 'var(--green-tint)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 5px' }}>
                <Droplets size={14} />
              </div>
              <div className="tabular" style={{ fontSize: 13.5, fontWeight: 700 }}>{rx.amount || '—'}</div>
              <div className="ra-meta" style={{ fontSize: 11 }}>{rx.perUnit || ''}</div>
            </div>
            <div className="ra-card" style={{ padding: 10, borderRadius: 14 }}>
              <div style={{ width: 28, height: 28, borderRadius: 99, background: 'var(--sky-card)', color: 'var(--info)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 5px' }}>
                <Clock size={14} />
              </div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{rx.timing || '—'}</div>
              <div className="ra-meta" style={{ fontSize: 11 }}>{t('समय', 'Timing')}</div>
            </div>
            <div className="ra-card" style={{ padding: 10, borderRadius: 14 }}>
              <div style={{ width: 28, height: 28, borderRadius: 99, background: 'var(--yellow-card)', color: 'var(--warning)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 5px' }}>
                <Calendar size={14} />
              </div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{rx.repeat || '—'}</div>
              <div className="ra-meta" style={{ fontSize: 11 }}>{t('अंतराल', 'Interval')}</div>
            </div>
          </div>
        </section>
      )}

      {/* Prevention Tips */}
      {(report.tips || []).length > 0 && (
        <section className="ra-card stack-xs">
          <h3 className="ra-card-title">{t('बचाव व देखभाल', 'Prevention & Care')}</h3>
          {report.tips.map((tip, i) => (
            <div key={i} className="row" style={{ alignItems: 'flex-start', gap: 8, fontSize: 13.5, color: 'var(--text-2)', paddingTop: 3 }}>
              <CheckCircle2 size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{tip}</span>
            </div>
          ))}
        </section>
      )}

      {/* Actions */}
      <div className="grid-2">
        <PrimaryButton variant="soft" onClick={() => onAskGpt(report.diseaseName)}>
          <MessageSquare size={16} /> {t('FAQ में पूछें', 'Ask FAQ')}
        </PrimaryButton>
        <PrimaryButton onClick={() => onSave(report)}>
          <Bookmark size={16} /> {t('सेव करें', 'Save Report')}
        </PrimaryButton>
      </div>
      <PrimaryButton variant="outline" onClick={onScanAgain}>
        <Camera size={16} /> {t('दोबारा स्कैन करें', 'Scan Again')}
      </PrimaryButton>
    </div>
  );
}
