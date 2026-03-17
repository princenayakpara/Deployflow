// client/src/components/PrivateRoute.jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Wraps protected routes.
 * - Shows nothing while session is being hydrated (avoids flash of login page)
 * - Redirects to /login with `?next=<current-path>` so we can redirect back
 */
function PrivateRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{
        minHeight:      '100vh',
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'center',
        background:     '#0a0a0f',
      }}>
        <div style={{
          width:        32,
          height:       32,
          border:       '2px solid #2a2a3a',
          borderTop:    '2px solid #7c6af7',
          borderRadius: '50%',
          animation:    'spin 0.8s linear infinite',
        }}/>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ next: location.pathname }} replace />;
  }

  return children;
}

export default PrivateRoute;
