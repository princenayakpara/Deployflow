import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function AuthCallback() {
  const { handleOAuthTokens } = useAuth();
  const navigate = useNavigate();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const params      = new URLSearchParams(window.location.search);
    const accessToken  = params.get('accessToken');
    const refreshToken = params.get('refreshToken');
    const error        = params.get('error');

    if (error) {
      toast.error('Google login failed. Please try again.');
      navigate('/login');
      return;
    }

    if (!accessToken || !refreshToken) {
      toast.error('Missing auth tokens');
      navigate('/login');
      return;
    }

    handleOAuthTokens(accessToken, refreshToken)
      .then(() => {
        toast.success('Signed in with Google!');
        navigate('/dashboard', { replace: true });
      })
      .catch(() => {
        toast.error('Authentication failed');
        navigate('/login');
      });
  }, [handleOAuthTokens, navigate]);

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', gap: 16,
    }}>
      <div style={{
        width: 36, height: 36,
        border: '2px solid var(--border)', borderTop: '2px solid var(--violet3)',
        borderRadius: '50%', animation: 'spin .8s linear infinite',
      }} />
      <div style={{ fontSize: 14, color: 'var(--text2)' }}>Completing sign in...</div>
    </div>
  );
}
