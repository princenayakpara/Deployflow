import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import AppShell from './components/AppShell';

// Pages
import Login        from './pages/Login';
import AuthCallback from './pages/AuthCallback';
import Dashboard    from './pages/Dashboard';
import Projects     from './pages/Projects';
import Deployments  from './pages/Deployments';
import Domains      from './pages/Domains';
import Settings     from './pages/Settings';
import Landing      from './pages/Landing';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#16161f',
              color: '#e8e8f0',
              border: '1px solid #363648',
              fontFamily: "'Syne', sans-serif",
              fontSize: '13px',
            },
            success: { iconTheme: { primary: '#22c55e', secondary: '#16161f' } },
            error:   { iconTheme: { primary: '#ef4444', secondary: '#16161f' } },
          }}
        />
        <Routes>
          {/* Public */}
          <Route path="/"               element={<Landing />} />
          <Route path="/login"          element={<Login />} />
          <Route path="/auth/callback"  element={<AuthCallback />} />

          {/* Protected — wrapped in the sidebar/topbar shell */}
          <Route element={
            <PrivateRoute>
              <AppShell />
            </PrivateRoute>
          }>
            <Route path="/dashboard"     element={<Dashboard />} />
            <Route path="/projects"      element={<Projects />} />
            <Route path="/deployments"   element={<Deployments />} />
            <Route path="/domains"       element={<Domains />} />
            <Route path="/settings"      element={<Settings />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
