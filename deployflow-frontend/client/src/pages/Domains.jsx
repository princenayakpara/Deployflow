import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { domainsApi, projectsApi } from '../utils/api';
import { Badge, Button, Modal, Input, Select, PageHeader, EmptyState, Spinner } from '../components/UI';

export default function Domains() {
  const [domains,   setDomains]   = useState([]);
  const [projects,  setProjects]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ domain:'', projectId:'' });

  useEffect(() => {
    Promise.all([domainsApi.list(), projectsApi.list()])
      .then(([dRes, pRes]) => {
        setDomains(dRes.data.data);
        setProjects(pRes.data.data);
        if (pRes.data.data[0]) setForm(f => ({ ...f, projectId: pRes.data.data[0]._id }));
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAdd = async () => {
    if (!form.domain || !form.projectId) { toast.error('Fill all fields'); return; }
    try {
      const { data } = await domainsApi.add(form);
      setDomains(p => [data.data, ...p]);
      setShowModal(false);
      setForm(f => ({ ...f, domain:'' }));
      toast.success('Domain added! DNS propagation may take up to 48h');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add domain');
    }
  };

  const handleDelete = async (id, domain) => {
    if (!window.confirm(`Remove "${domain}"?`)) return;
    try {
      await domainsApi.delete(id);
      setDomains(p => p.filter(x => x._id !== id));
      toast.success('Domain removed');
    } catch { toast.error('Failed to remove domain'); }
  };

  const handleVerify = async (id) => {
    try {
      const { data } = await domainsApi.verify(id);
      setDomains(p => p.map(d => d._id === id ? data.data : d));
      toast[data.verified ? 'success' : 'error'](data.message);
    } catch { toast.error('Verification failed'); }
  };

  if (loading) return <div style={{ display:'flex', justifyContent:'center', paddingTop:80 }}><Spinner size={32}/></div>;

  return (
    <div>
      <PageHeader
        title="Domains"
        subtitle={`${domains.length} domain${domains.length !== 1 ? 's' : ''} configured`}
        action={<Button onClick={() => setShowModal(true)}>＋ Add Domain</Button>}
      />

      {/* Info card */}
      <div style={{ background:'rgba(124,106,247,.06)', border:'1px solid rgba(124,106,247,.2)', borderRadius:'var(--r2)', padding:16, marginBottom:24, display:'flex', gap:12 }}>
        <div style={{ color:'var(--violet2)', fontSize:16 }}>🔒</div>
        <div>
          <div style={{ fontSize:13, fontWeight:600, color:'var(--violet2)', marginBottom:4 }}>SSL Auto-provisioned</div>
          <div style={{ fontSize:12, color:'var(--text2)' }}>
            DeployFlow auto-provisions Let's Encrypt SSL for all custom domains. Point your CNAME to{' '}
            <code style={{ fontFamily:'var(--mono)', fontSize:11, color:'var(--violet2)' }}>cname.deployflow.app</code>
          </div>
        </div>
      </div>

      {domains.length === 0 ? (
        <EmptyState icon="🌐" title="No domains yet" subtitle="Add a custom domain to get started"
          action={<Button onClick={() => setShowModal(true)}>＋ Add Domain</Button>} />
      ) : (
        <div style={{ background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:'var(--r2)', overflow:'hidden' }}>
          {/* Header */}
          <div style={{ padding:'12px 16px', borderBottom:'1px solid var(--border)', background:'var(--bg2)', display:'grid', gridTemplateColumns:'2fr 2fr 1fr 1fr auto', gap:16 }}>
            {['Domain','Project','Status','SSL',''].map(h => (
              <div key={h} style={{ fontSize:11, fontWeight:600, color:'var(--text2)', textTransform:'uppercase', letterSpacing:.5 }}>{h}</div>
            ))}
          </div>

          {domains.map(d => (
            <div key={d._id} style={{ padding:'14px 16px', borderBottom:'1px solid var(--border)', display:'grid', gridTemplateColumns:'2fr 2fr 1fr 1fr auto', gap:16, alignItems:'center' }}>
              <div style={{ fontFamily:'var(--mono)', fontSize:13, fontWeight:600 }}>{d.domain}</div>
              <div style={{ fontSize:13, color:'var(--text2)' }}>{d.projectId?.name || '—'}</div>
              <div><Badge status={d.status} /></div>
              <div>
                {d.sslActive
                  ? <span style={{ display:'inline-flex', alignItems:'center', gap:4, fontSize:11, fontWeight:600, padding:'2px 8px', borderRadius:20, background:'rgba(34,197,94,.1)', color:'#4ade80' }}>🔒 Secured</span>
                  : <span style={{ fontSize:12, color:'var(--text2)' }}>Pending...</span>
                }
              </div>
              <div style={{ display:'flex', gap:6 }}>
                {d.status !== 'active' && (
                  <Button variant="ghost" size="sm" onClick={() => handleVerify(d._id)}>Verify</Button>
                )}
                <Button variant="danger" size="sm" onClick={() => handleDelete(d._id, d.domain)}>✕</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Add Custom Domain" subtitle="Connect a domain to one of your projects">
        <Input label="Domain Name" placeholder="example.com" value={form.domain}
          onChange={e => setForm(p => ({ ...p, domain: e.target.value.toLowerCase() }))} mono />
        <Select label="Assign to Project" value={form.projectId}
          onChange={e => setForm(p => ({ ...p, projectId: e.target.value }))}>
          {projects.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
        </Select>
        {/* DNS instructions */}
        <div style={{ background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'var(--r)', padding:'12px 14px', marginBottom:16 }}>
          <div style={{ fontSize:12, fontWeight:600, color:'var(--text2)', marginBottom:8 }}>DNS Configuration</div>
          <div style={{ display:'grid', gridTemplateColumns:'auto auto 1fr', gap:'4px 12px', fontFamily:'var(--mono)', fontSize:12 }}>
            <span style={{ color:'var(--text2)' }}>Type</span><span>CNAME</span><span/>
            <span style={{ color:'var(--text2)' }}>Host</span><span>@</span><span/>
            <span style={{ color:'var(--text2)' }}>Value</span><span style={{ color:'var(--violet2)' }}>cname.deployflow.app</span><span/>
          </div>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="ghost" onClick={() => setShowModal(false)} style={{ flex:1, justifyContent:'center' }}>Cancel</Button>
          <Button onClick={handleAdd} style={{ flex:1, justifyContent:'center' }}>＋ Add Domain</Button>
        </div>
      </Modal>
    </div>
  );
}
