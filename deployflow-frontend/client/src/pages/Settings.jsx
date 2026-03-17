import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { Card, Button, Input, Divider, PageHeader } from '../components/UI';

const TABS = ['Profile', 'Security', 'Notifications', 'Advanced'];

export default function Settings() {
  const { user, updateUser, logout } = useAuth();
  const navigate    = useNavigate();
  const [activeTab, setActiveTab] = useState('Profile');

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your account and preferences" />

      {/* Tab row */}
      <div style={{ display:'flex', borderBottom:'1px solid var(--border)', marginBottom:28 }}>
        {TABS.map(t => (
          <div key={t} onClick={() => setActiveTab(t)}
            style={{
              padding:'10px 18px', fontSize:13, fontWeight:600, cursor:'pointer',
              borderBottom:`2px solid ${activeTab===t ? 'var(--violet2)' : 'transparent'}`,
              color: activeTab===t ? 'var(--violet2)' : 'var(--text2)',
              marginBottom:-1, transition:'all .15s',
            }}
          >{t}</div>
        ))}
      </div>

      <div style={{ maxWidth:560 }}>
        {activeTab === 'Profile'       && <ProfileTab user={user} updateUser={updateUser} />}
        {activeTab === 'Security'      && <SecurityTab user={user} />}
        {activeTab === 'Notifications' && <NotificationsTab />}
        {activeTab === 'Advanced'      && <AdvancedTab logout={logout} navigate={navigate} />}
      </div>
    </div>
  );
}

/* ── Profile Tab ── */
function ProfileTab({ user, updateUser }) {
  const [form,   setForm]   = useState({ name: user?.name || '', email: user?.email || '' });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      updateUser(form);
      toast.success('Profile updated!');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <SectionTitle>Profile Information</SectionTitle>

      {/* Avatar row */}
      <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:24 }}>
        <div style={{
          width:56, height:56, borderRadius:'50%', flexShrink:0, overflow:'hidden',
          background:'linear-gradient(135deg,var(--violet3),var(--violet))',
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:18, fontWeight:600, color:'#fff',
        }}>
          {user?.avatar
            ? <img src={user.avatar} alt={user.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
            : (user?.name?.slice(0,2) || 'U').toUpperCase()
          }
        </div>
        <div>
          <Button variant="ghost" size="sm">Upload photo</Button>
          <div style={{ fontSize:12, color:'var(--text2)', marginTop:4 }}>JPG, PNG or GIF · Max 2 MB</div>
        </div>
      </div>

      <Input label="Display Name"    value={form.name}  onChange={e => setForm(p => ({...p, name:  e.target.value}))} />
      <Input label="Email Address"   type="email" value={form.email} onChange={e => setForm(p => ({...p, email: e.target.value}))} />
      <Input label="Username (auto)" value={(user?.name||'').toLowerCase().replace(/\s+/g,'')} mono style={{ opacity:.6, cursor:'not-allowed' }} />

      <Button onClick={handleSave} disabled={saving}>
        {saving ? 'Saving…' : 'Save changes'}
      </Button>
    </div>
  );
}

/* ── Security Tab ── */
function SecurityTab({ user }) {
  const [pwForm, setPwForm] = useState({ current:'', newPw:'', confirm:'' });
  const [tokens, setTokens] = useState([
    { id:'tok1', label:'deployflow_tok_••••••9f2a', created:'14 days ago' },
  ]);

  const handlePwChange = (e) => {
    e.preventDefault();
    if (pwForm.newPw !== pwForm.confirm) { toast.error('Passwords do not match'); return; }
    if (pwForm.newPw.length < 8)         { toast.error('Min 8 characters'); return; }
    toast.success('Password updated!');
    setPwForm({ current:'', newPw:'', confirm:'' });
  };

  const generateToken = () => {
    setTokens(p => [...p, {
      id:      'tok_' + Math.random().toString(36).slice(2,8),
      label:   'deployflow_tok_••••••' + Math.random().toString(36).slice(2,6),
      created: 'Just now',
    }]);
    toast.success('Token generated — copy it now!');
  };

  return (
    <div>
      <SectionTitle>Authentication</SectionTitle>
      <Card style={{ marginBottom:16, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <span style={{ color:'var(--green)', fontSize:16 }}>✓</span>
          <div>
            <div style={{ fontSize:13, fontWeight:600 }}>Google OAuth</div>
            <div style={{ fontSize:12, color:'var(--text2)' }}>Connected as {user?.email}</div>
          </div>
        </div>
        <Button variant="ghost" size="sm">Disconnect</Button>
      </Card>

      <Divider />
      <SectionTitle>Change Password</SectionTitle>
      <form onSubmit={handlePwChange}>
        <Input label="Current Password"     type="password" placeholder="••••••••"
          value={pwForm.current}  onChange={e => setPwForm(p => ({...p, current: e.target.value}))} />
        <Input label="New Password"         type="password" placeholder="min. 8 characters"
          value={pwForm.newPw}    onChange={e => setPwForm(p => ({...p, newPw:   e.target.value}))} />
        <Input label="Confirm New Password" type="password" placeholder="••••••••"
          value={pwForm.confirm}  onChange={e => setPwForm(p => ({...p, confirm: e.target.value}))} />
        <Button type="submit">Update password</Button>
      </form>

      <Divider />
      <SectionTitle>API Tokens</SectionTitle>
      {tokens.map(t => (
        <Card key={t.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
          <div>
            <div style={{ fontFamily:'var(--mono)', fontSize:12, fontWeight:600, marginBottom:2 }}>{t.label}</div>
            <div style={{ fontSize:11, color:'var(--text2)' }}>Created {t.created}</div>
          </div>
          <Button variant="danger" size="sm" onClick={() => { setTokens(p => p.filter(x => x.id !== t.id)); toast.success('Token revoked'); }}>
            Revoke
          </Button>
        </Card>
      ))}
      <Button variant="ghost" size="sm" onClick={generateToken} style={{ marginTop:4 }}>＋ Generate new token</Button>
    </div>
  );
}

/* ── Notifications Tab ── */
function NotificationsTab() {
  const [prefs, setPrefs] = useState({
    deploySuccess: true,  deployFailure: true,
    sslExpiry:     true,  weeklyDigest:  false,
    domainVerified:true,
  });

  const ITEMS = [
    { key:'deploySuccess',  label:'Deployment success',      sub:'When a deployment completes successfully' },
    { key:'deployFailure',  label:'Deployment failure',      sub:'When a build fails or times out' },
    { key:'sslExpiry',      label:'SSL certificate expiry',  sub:'30 days before your certificate expires' },
    { key:'weeklyDigest',   label:'Weekly usage digest',     sub:'Summary of builds, bandwidth and uptime' },
    { key:'domainVerified', label:'Domain verified',         sub:'When DNS propagation completes' },
  ];

  return (
    <div>
      <SectionTitle>Email Notifications</SectionTitle>
      <Card style={{ padding:0, overflow:'hidden' }}>
        {ITEMS.map((item, i) => (
          <div key={item.key} style={{
            display:'flex', alignItems:'center', justifyContent:'space-between',
            padding:'14px 20px',
            borderBottom: i < ITEMS.length-1 ? '1px solid var(--border)' : 'none',
          }}>
            <div>
              <div style={{ fontSize:13, fontWeight:600, marginBottom:2 }}>{item.label}</div>
              <div style={{ fontSize:12, color:'var(--text2)' }}>{item.sub}</div>
            </div>
            <Toggle
              on={prefs[item.key]}
              onClick={() => { setPrefs(p => ({...p, [item.key]: !p[item.key]})); toast.success('Preference saved'); }}
            />
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ── Advanced Tab ── */
function AdvancedTab({ logout, navigate }) {
  const [envRows, setEnvRows] = useState([
    { key:'NODE_ENV', val:'production' },
    { key:'API_URL',  val:'' },
  ]);
  const [deleting, setDeleting] = useState(false);

  const addRow    = () => setEnvRows(p => [...p, { key:'', val:'' }]);
  const setRow    = (i, field, val) => setEnvRows(rows => rows.map((r,j) => j===i ? {...r,[field]:val} : r));
  const removeRow = (i) => setEnvRows(rows => rows.filter((_,j) => j!==i));

  const handleDelete = async () => {
    if (!window.confirm('Permanently delete your account? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await logout();
      navigate('/login');
    } catch {
      toast.error('Failed to delete account');
      setDeleting(false);
    }
  };

  return (
    <div>
      <SectionTitle>Global Environment Variables</SectionTitle>
      <div style={{ marginBottom:12 }}>
        {envRows.map((r, i) => (
          <div key={i} style={{ display:'flex', gap:8, marginBottom:8 }}>
            <input
              placeholder="KEY" value={r.key}
              onChange={e => setRow(i,'key',e.target.value)}
              style={envInputStyle}
              onFocus={e => e.target.style.borderColor='var(--violet3)'}
              onBlur={e  => e.target.style.borderColor='var(--border)'}
            />
            <input
              placeholder="value" value={r.val}
              type={r.key.toLowerCase().includes('secret')||r.key.toLowerCase().includes('pass') ? 'password' : 'text'}
              onChange={e => setRow(i,'val',e.target.value)}
              style={{ ...envInputStyle, flex:2 }}
              onFocus={e => e.target.style.borderColor='var(--violet3)'}
              onBlur={e  => e.target.style.borderColor='var(--border)'}
            />
            <Button variant="danger" size="sm" onClick={() => removeRow(i)}>✕</Button>
          </div>
        ))}
      </div>
      <div style={{ display:'flex', gap:8, marginBottom:32 }}>
        <Button variant="ghost" size="sm" onClick={addRow}>＋ Add variable</Button>
        <Button size="sm" onClick={() => toast.success('Environment variables saved!')}>Save variables</Button>
      </div>

      <Divider />

      {/* Danger zone */}
      <div style={{
        border:'1px solid rgba(239,68,68,.25)', borderRadius:'var(--r2)',
        padding:20, background:'rgba(239,68,68,.04)',
      }}>
        <div style={{ fontSize:14, fontWeight:700, color:'#f87171', marginBottom:4 }}>Danger Zone</div>
        <div style={{ fontSize:13, color:'var(--text2)', marginBottom:16, lineHeight:1.6 }}>
          Permanently delete your account, all projects, deployments, and data. This action cannot be undone.
        </div>
        <Button variant="danger" onClick={handleDelete} disabled={deleting}>
          {deleting ? 'Deleting…' : '🗑 Delete Account'}
        </Button>
      </div>
    </div>
  );
}

/* ── Shared helpers ── */
function SectionTitle({ children }) {
  return (
    <div style={{ fontSize:14, fontWeight:700, marginBottom:16, paddingBottom:10, borderBottom:'1px solid var(--border)' }}>
      {children}
    </div>
  );
}

function Toggle({ on, onClick }) {
  return (
    <div onClick={onClick} style={{
      width:36, height:20, borderRadius:10, cursor:'pointer', flexShrink:0,
      background: on ? 'var(--violet3)' : 'var(--border2)',
      position:'relative', transition:'background .2s',
    }}>
      <div style={{
        position:'absolute', top:2,
        left: on ? 18 : 2,
        width:16, height:16, borderRadius:'50%',
        background:'#fff', transition:'left .2s',
        boxShadow:'0 1px 3px rgba(0,0,0,.3)',
      }} />
    </div>
  );
}

const envInputStyle = {
  flex:1, background:'var(--bg2)', border:'1px solid var(--border)',
  borderRadius:'var(--r)', padding:'8px 10px', color:'var(--text)',
  fontSize:12, fontFamily:'var(--mono)', transition:'border-color .15s',
};
