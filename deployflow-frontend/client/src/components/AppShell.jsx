import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './AppShell.module.css';

const NAV = [
  { to: '/dashboard',   label: 'Dashboard',    icon: GridIcon },
  { to: '/projects',    label: 'Projects',     icon: RocketIcon },
  { to: '/deployments', label: 'Deployments',  icon: ActivityIcon },
  { to: '/domains',     label: 'Domains',      icon: GlobeIcon },
  { to: '/settings',    label: 'Settings',     icon: SettingsIcon },
];

const PAGE_META = {
  '/dashboard':   ['Dashboard',   'Welcome back'],
  '/projects':    ['Projects',    'Manage your deployments'],
  '/deployments': ['Deployments', 'All deployment history'],
  '/domains':     ['Domains',     'Custom domain management'],
  '/settings':    ['Settings',    'Account & preferences'],
};

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const path  = window.location.pathname;
  const [title, sub] = PAGE_META[path] || ['DeployFlow', ''];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className={styles.layout}>
      {/* ── Sidebar ── */}
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.open : ''}`}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>DF</div>
          <span className={styles.logoText}>DeployFlow</span>
        </div>

        <nav className={styles.nav}>
          <div className={styles.navLabel}>Navigation</div>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.active : ''}`
              }
              onClick={() => setSidebarOpen(false)}
            >
              <Icon />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <button className={styles.userChip} onClick={handleLogout} title="Click to logout">
            <div className={styles.avatar}>
              {user?.avatar
                ? <img src={user.avatar} alt={user.name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                : (user?.name?.slice(0, 2) || 'U').toUpperCase()
              }
            </div>
            <div className={styles.userInfo}>
              <div className={styles.userName}>{user?.name}</div>
              <div className={styles.userEmail}>{user?.email}</div>
            </div>
          </button>
        </div>
      </aside>

      {/* Overlay on mobile */}
      {sidebarOpen && (
        <div className={styles.overlay} onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Main area ── */}
      <div className={styles.mainArea}>
        <header className={styles.topbar}>
          <button className={styles.hamburger} onClick={() => setSidebarOpen(p => !p)}>
            <MenuIcon />
          </button>
          <div>
            <div className={styles.topbarTitle}>{title}</div>
            <div className={styles.topbarSub}>{sub}</div>
          </div>
          <div className={styles.topbarRight}>
            <div className={styles.iconBtn}><BellIcon /></div>
            <div className={styles.iconBtn}><GithubIcon /></div>
            <div className={styles.avatarSm}>
              {user?.name?.slice(0, 2).toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        <main className={styles.pageContent}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/* ── Inline SVG Icons ── */
function GridIcon()     { return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1.5" y="1.5" width="5" height="5" rx="1.5"/><rect x="9.5" y="1.5" width="5" height="5" rx="1.5"/><rect x="1.5" y="9.5" width="5" height="5" rx="1.5"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.5"/></svg>; }
function RocketIcon()   { return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1C8 1 13 3 13 9L11 11H5L3 9C3 3 8 1 8 1Z"/><circle cx="8" cy="7" r="1.5"/><path d="M5 11L4 14H12L11 11"/></svg>; }
function ActivityIcon() { return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="1,8 4,5 6,10 9,3 12,7 14,5 15,6"/></svg>; }
function GlobeIcon()    { return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6.5"/><ellipse cx="8" cy="8" rx="2.5" ry="6.5"/><line x1="1.5" y1="8" x2="14.5" y2="8"/></svg>; }
function SettingsIcon() { return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="2.5"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M2.93 2.93l1.41 1.41M11.66 11.66l1.41 1.41M2.93 13.07l1.41-1.41M11.66 4.34l1.41-1.41"/></svg>; }
function BellIcon()     { return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1.5a4.5 4.5 0 014.5 4.5v3l1 2H2.5l1-2V6A4.5 4.5 0 018 1.5z"/><path d="M6.5 12.5a1.5 1.5 0 003 0"/></svg>; }
function GithubIcon()   { return <svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 .5C3.86.5.5 3.86.5 8a7.5 7.5 0 005.14 7.12c.37.07.5-.16.5-.36v-1.27C4.03 14 3.6 12.52 3.6 12.52c-.34-.87-.84-1.1-.84-1.1-.69-.47.05-.46.05-.46.76.05 1.16.78 1.16.78.67 1.15 1.76.82 2.2.63.07-.49.26-.82.48-1.01-1.67-.19-3.42-.83-3.42-3.71 0-.82.29-1.49.77-2.01-.08-.19-.33-.95.07-1.99 0 0 .63-.2 2.06.77A7.17 7.17 0 018 4.97c.64 0 1.28.09 1.88.25 1.43-.97 2.06-.77 2.06-.77.4 1.04.15 1.8.07 1.99.48.52.77 1.19.77 2.01 0 2.89-1.76 3.52-3.43 3.71.27.23.51.69.51 1.39v2.07c0 .2.14.44.52.36A7.5 7.5 0 0015.5 8C15.5 3.86 12.14.5 8 .5z"/></svg>; }
function MenuIcon()     { return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="2" y1="4" x2="14" y2="4"/><line x1="2" y1="8" x2="14" y2="8"/><line x1="2" y1="12" x2="14" y2="12"/></svg>; }
