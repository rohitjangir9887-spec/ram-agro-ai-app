import React from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Volume2,
  Square,
  WifiOff,
  Home,
  MapPin,
  UserRound,
  ScanLine,
  Store,
  FileText,
  X,
  AlertCircle,
} from 'lucide-react';

export function AppHeader({ title, onBack, right }) {
  return (
    <header className="ra-header">
      <div className="row" style={{ minWidth: 0 }}>
        {onBack && (
          <button onClick={onBack} className="btn-reset ra-icon-btn" aria-label="Back">
            <ChevronLeft size={22} />
          </button>
        )}
        <h1 className="ra-page-title truncate">{title}</h1>
      </div>
      <div className="ra-header-actions">{right}</div>
    </header>
  );
}

export function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <div className="ra-section-head">
      <h2 className="ra-section-title">{title}</h2>
      {actionLabel && onAction && (
        <button onClick={onAction} className="btn-reset ra-section-link">
          <span>{actionLabel}</span>
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}

export function PrimaryButton({ children, onClick, variant = 'primary', compact = false, disabled = false, type = 'button', style }) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`btn-reset ra-btn ${variant} ${compact ? 'compact' : ''}`}
      style={style}
    >
      {children}
    </button>
  );
}

export function SearchBar({ value, onChange, placeholder, onClear, id }) {
  return (
    <div className="ra-search">
      <Search size={18} color="var(--text-muted)" />
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {value && (
        <button onClick={onClear || (() => onChange(''))} className="btn-reset" aria-label="Clear" style={{ color: 'var(--text-muted)', display: 'flex' }}>
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function StatusBadge({ children, tone = 'neutral' }) {
  return <span className={`ra-badge ${tone}`}>{children}</span>;
}

export function AudioControls({ speaking, onToggle, labelListen = 'सुनें', labelStop = 'रोकें' }) {
  return (
    <button
      onClick={onToggle}
      className="btn-reset"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 12px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        background: speaking ? 'var(--primary)' : 'var(--green-tint)',
        color: speaking ? '#FFFFFF' : 'var(--primary)',
      }}
    >
      {speaking ? (
        <>
          <span className="eq-bars"><span /><span /><span /></span>
          <Square size={12} fill="currentColor" />
          <span>{labelStop}</span>
        </>
      ) : (
        <>
          <Volume2 size={15} />
          <span>{labelListen}</span>
        </>
      )}
    </button>
  );
}

export function OfflineBanner({ lang }) {
  return (
    <div className="ra-offline-banner">
      <WifiOff size={14} />
      <span>{lang === 'en' ? 'Offline mode — showing saved data' : 'ऑफ़लाइन मोड — सेव की गई जानकारी दिख रही है'}</span>
    </div>
  );
}

export function LoadingSkeleton({ height = 64, style }) {
  return <div className="ra-skeleton" style={{ height, width: '100%', ...style }} />;
}

export function EmptyState({ icon, title, desc, actionLabel, onAction }) {
  return (
    <div className="ra-card stack-sm" style={{ alignItems: 'center', textAlign: 'center', padding: '28px 18px' }}>
      <div style={{ width: 48, height: 48, borderRadius: 14, background: 'var(--surface-2)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {icon || <AlertCircle size={24} />}
      </div>
      <div className="ra-card-title">{title}</div>
      {desc && <p className="ra-card-sub" style={{ maxWidth: 280 }}>{desc}</p>}
      {actionLabel && onAction && (
        <PrimaryButton onClick={onAction} compact style={{ width: 'auto', padding: '0 18px', marginTop: 4 }}>
          {actionLabel}
        </PrimaryButton>
      )}
    </div>
  );
}

export function BottomSheet({ open, onClose, title, children }) {
  if (!open) return null;
  return createPortal(
    <div className="ra-backdrop" onClick={onClose}>
      <div className="ra-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="ra-sheet-handle" />
        {title && (
          <div className="row-between" style={{ marginBottom: 12 }}>
            <h3 className="ra-card-title" style={{ fontSize: 16.5 }}>{title}</h3>
            <button onClick={onClose} className="btn-reset ra-icon-btn" aria-label="Close"><X size={20} /></button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'हटाएँ', cancelLabel = 'रद्द करें', onConfirm, onCancel }) {
  if (!open) return null;
  return createPortal(
    <div className="ra-backdrop center" onClick={onCancel}>
      <div className="ra-dialog stack-sm" onClick={(e) => e.stopPropagation()}>
        <h3 className="ra-card-title" style={{ fontSize: 16 }}>{title}</h3>
        <p className="ra-card-sub">{message}</p>
        <div className="grid-2" style={{ marginTop: 6 }}>
          <PrimaryButton variant="outline" compact onClick={onCancel}>{cancelLabel}</PrimaryButton>
          <PrimaryButton variant="danger" compact onClick={onConfirm}>{confirmLabel}</PrimaryButton>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function BottomNavigation({ screen, lang, onNavigate, onScan }) {
  const isBazaar = screen === 'bazaar' || screen === 'mandi' || screen === 'dealers';
  const items = [
    { id: 'home', hi: 'होम', en: 'Home', Icon: Home, active: screen === 'home', go: () => onNavigate('home') },
    { id: 'gps', hi: 'GPS', en: 'GPS', Icon: MapPin, active: ['map','farms'].includes(screen), go: () => onNavigate('map') },
    { id: 'scan', hi: 'स्कैन', en: 'Scan', Icon: ScanLine, isScan: true, active: screen === 'scanner', go: onScan },
    { id: 'bazaar', hi: 'बाज़ार', en: 'Bazaar', Icon: Store, active: isBazaar, go: () => onNavigate('bazaar', { tab: 'mandi' }) },
    { id: 'profile', hi: 'प्रोफ़ाइल', en: 'Profile', Icon: UserRound, active: ['profile','reports','admin'].includes(screen), go: () => onNavigate('profile') },
  ];
  return (
    <nav className="ra-bottom-nav" aria-label="Main navigation">
      {items.map(({ id, hi, en, Icon, active, isScan, go }) => (
        <button key={id} onClick={go} className={`btn-reset ra-nav-btn ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
          {isScan ? (
            <span className="ra-nav-scan"><Icon size={20} strokeWidth={2} /></span>
          ) : (
            <span className="ra-nav-pill"><Icon size={20} strokeWidth={active ? 2.1 : 1.75} /></span>
          )}
          <span>{lang === 'en' ? en : hi}</span>
        </button>
      ))}
    </nav>
  );
}
