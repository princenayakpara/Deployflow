import React from 'react';

/* ── Badge ── */
export function Badge({ status }) {
  const map = {
    ready:    { bg: 'rgba(34,197,94,.12)',   color: '#4ade80', dot: '#22c55e' },
    building: { bg: 'rgba(234,179,8,.12)',   color: '#facc15', dot: '#eab308', pulse: true },
    queued:   { bg: 'rgba(148,163,184,.1)',  color: '#94a3b8', dot: '#94a3b8' },
    failed:   { bg: 'rgba(239,68,68,.12)',   color: '#f87171', dot: '#ef4444' },
    active:   { bg: 'rgba(34,197,94,.12)',   color: '#4ade80', dot: '#22c55e' },
    pending:  { bg: 'rgba(148,163,184,.1)',  color: '#94a3b8', dot: '#94a3b8' },
    error:    { bg: 'rgba(239,68,68,.12)',   color: '#f87171', dot: '#ef4444' },
    idle:     { bg: 'rgba(148,163,184,.08)', color: '#94a3b8', dot: '#64748b' },
  };
  const s = map[status] || map.idle;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 9px', borderRadius: 20,
      background: s.bg, color: s.color,
      fontSize: 11, fontWeight: 600,
    }}>
      <span style={{
        width: 5, height: 5, borderRadius: '50%', background: s.dot,
        animation: s.pulse ? 'pulse 1s infinite' : 'none',
        display: 'inline-block',
      }} />
      {status}
    </span>
  );
}

/* ── Button ── */
export function Button({ children, variant = 'primary', size = 'md', onClick, disabled, style: extraStyle, type = 'button' }) {
  const base = {
    display: 'inline-flex', alignItems: 'center', gap: 7,
    borderRadius: 'var(--r)', fontFamily: 'var(--font)',
    fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'all .15s', border: '1px solid transparent',
    opacity: disabled ? 0.55 : 1,
  };
  const sizes = {
    sm: { padding: '5px 12px', fontSize: 12 },
    md: { padding: '8px 16px', fontSize: 13 },
    lg: { padding: '11px 22px', fontSize: 14 },
  };
  const variants = {
    primary: { background: 'var(--violet3)', color: '#fff', borderColor: 'transparent' },
    ghost:   { background: 'transparent', color: 'var(--text2)', borderColor: 'var(--border)' },
    danger:  { background: 'rgba(239,68,68,.12)', color: '#f87171', borderColor: 'rgba(239,68,68,.25)' },
  };
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      style={{ ...base, ...sizes[size], ...variants[variant], ...extraStyle }}
      onMouseEnter={e => {
        if (disabled) return;
        if (variant === 'primary') e.currentTarget.style.background = 'var(--violet)';
        if (variant === 'ghost')   e.currentTarget.style.background = 'var(--bg4)';
      }}
      onMouseLeave={e => {
        if (disabled) return;
        if (variant === 'primary') e.currentTarget.style.background = 'var(--violet3)';
        if (variant === 'ghost')   e.currentTarget.style.background = 'transparent';
      }}
    >
      {children}
    </button>
  );
}

/* ── Card ── */
export function Card({ children, style }) {
  return (
    <div style={{
      background: 'var(--bg3)', border: '1px solid var(--border)',
      borderRadius: 'var(--r2)', padding: 20, ...style,
    }}>
      {children}
    </div>
  );
}

/* ── Input ── */
export function Input({ label, type = 'text', placeholder, value, onChange, mono, style }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && (
        <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>
          {label}
        </label>
      )}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        style={{
          width: '100%', background: 'var(--bg2)',
          border: '1px solid var(--border)', borderRadius: 'var(--r)',
          padding: '9px 12px', color: 'var(--text)', fontSize: 13,
          fontFamily: mono ? 'var(--mono)' : 'var(--font)',
          transition: 'border-color .15s', ...style,
        }}
        onFocus={e  => e.target.style.borderColor = 'var(--violet3)'}
        onBlur={e   => e.target.style.borderColor = 'var(--border)'}
      />
    </div>
  );
}

/* ── Select ── */
export function Select({ label, value, onChange, children, style }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && (
        <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>
          {label}
        </label>
      )}
      <select
        value={value}
        onChange={onChange}
        style={{
          width: '100%', background: 'var(--bg2)',
          border: '1px solid var(--border)', borderRadius: 'var(--r)',
          padding: '9px 12px', color: 'var(--text)', fontSize: 13,
          fontFamily: 'var(--font)', cursor: 'pointer',
          transition: 'border-color .15s', ...style,
        }}
        onFocus={e => e.target.style.borderColor = 'var(--violet3)'}
        onBlur={e  => e.target.style.borderColor = 'var(--border)'}
      >
        {children}
      </select>
    </div>
  );
}

/* ── Modal ── */
export function Modal({ open, onClose, title, subtitle, children }) {
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)',
        zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(4px)',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--bg2)', border: '1px solid var(--border2)',
          borderRadius: 'var(--r3)', padding: 28, width: 480,
          maxWidth: '90vw', maxHeight: '85vh', overflowY: 'auto',
          animation: 'slideUp .2s ease',
        }}
      >
        {title && <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>{title}</div>}
        {subtitle && <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 22 }}>{subtitle}</div>}
        {children}
      </div>
    </div>
  );
}

/* ── Chip ── */
export function Chip({ children }) {
  return (
    <span style={{
      background: 'var(--bg4)', border: '1px solid var(--border)',
      borderRadius: 6, padding: '2px 8px', fontSize: 11,
      color: 'var(--text2)', fontFamily: 'var(--mono)',
    }}>
      {children}
    </span>
  );
}

/* ── Divider ── */
export function Divider() {
  return <div style={{ height: 1, background: 'var(--border)', margin: '16px 0' }} />;
}

/* ── Spinner ── */
export function Spinner({ size = 20 }) {
  return (
    <div style={{
      width: size, height: size,
      border: `2px solid var(--border)`, borderTop: `2px solid var(--violet3)`,
      borderRadius: '50%', animation: 'spin .8s linear infinite', flexShrink: 0,
    }} />
  );
}

/* ── Empty state ── */
export function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ fontSize: 36, marginBottom: 16, opacity: .4 }}>{icon}</div>
      <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 20 }}>{subtitle}</div>
      {action}
    </div>
  );
}

/* ── Page header ── */
export function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
      marginBottom: 28, flexWrap: 'wrap', gap: 12,
    }}>
      <div>
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' }}>{title}</div>
        {subtitle && <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}
