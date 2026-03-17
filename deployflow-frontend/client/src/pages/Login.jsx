import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const { login, loginWithGoogle } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const nextPath  = location.state?.next || '/dashboard';

  const [form, setForm]       = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);


  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate(nextPath, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: 'var(--bg)', position: 'relative', overflow: 'hidden',
    }}>
      {/* Background glow */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse 80% 60% at 50% -20%, rgba(124,106,247,.15), transparent)',
        pointerEvents: 'none',
      }} />

      <div style={{
        background: 'var(--bg2)', border: '1px solid var(--border)',
        borderRadius: 20, padding: '44px 40px', width: 400,
        position: 'relative', zIndex: 1, animation: 'slideUp .3s ease',
      }}>
        {/* Logo */}
        <div style={{
          width: 48, height: 48, background: 'var(--violet3)', borderRadius: 12,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22, fontWeight: 800, color: '#fff', margin: '0 auto 20px',
          letterSpacing: -2,
        }}>DF</div>

        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.8px', marginBottom: 8 }}>
            DeployFlow
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text2)', lineHeight: 1.5 }}>
            Deploy your projects instantly. Zero config, maximum control.
          </p>
        </div>

        {/* Google OAuth */}
        <button
          onClick={loginWithGoogle}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 10, padding: 12, background: 'var(--bg3)', border: '1px solid var(--border2)',
            borderRadius: 'var(--r)', color: 'var(--text)', fontSize: 14, fontWeight: 600,
            cursor: 'pointer', fontFamily: 'var(--font)', transition: 'all .15s',
            marginBottom: 20,
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg4)'; e.currentTarget.style.borderColor = 'var(--violet3)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg3)'; e.currentTarget.style.borderColor = 'var(--border2)'; }}
        >
          <GoogleSvg />
          Continue with Google
        </button>

        {/* Divider */}
        <div style={{ position: 'relative', margin: '20px 0', textAlign: 'center' }}>
          <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 1, background: 'var(--border)' }} />
          <span style={{ background: 'var(--bg2)', padding: '0 12px', fontSize: 12, color: 'var(--text2)', position: 'relative' }}>
            or sign in with email
          </span>
        </div>

        {/* Email form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            type="email" placeholder="Email address" required
            value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
            style={inputStyle}
            onFocus={e => e.target.style.borderColor = 'var(--violet3)'}
            onBlur={e  => e.target.style.borderColor = 'var(--border)'}
          />
          <input
            type="password" placeholder="Password" required
            value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
            style={inputStyle}
            onFocus={e => e.target.style.borderColor = 'var(--violet3)'}
            onBlur={e  => e.target.style.borderColor = 'var(--border)'}
          />
          <button
            type="submit" disabled={loading}
            style={{
              width: '100%', padding: 12, background: 'var(--violet3)', color: '#fff',
              border: 'none', borderRadius: 'var(--r)', fontSize: 14, fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .7 : 1,
              fontFamily: 'var(--font)', transition: 'background .15s',
            }}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        {/* Feature list */}
        <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {['Instant deployments from GitHub', 'Custom domains with SSL', 'Real-time build logs', 'Global edge network'].map(f => (
            <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text2)' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--violet3)', flexShrink: 0 }} />
              {f}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width: '100%', background: 'var(--bg3)', border: '1px solid var(--border)',
  borderRadius: 'var(--r)', padding: '10px 12px', color: 'var(--text)', fontSize: 13,
  fontFamily: 'var(--font)', transition: 'border-color .15s',
};

function GoogleSvg() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z"/>
      <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
    </svg>
  );
}
