import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { projectsApi, deploymentsApi } from '../utils/api';
import { Badge, Button, Modal, Input, Select, PageHeader, Chip, EmptyState, Spinner } from '../components/UI';

const FRAMEWORKS = ['Next.js','React','Vue','Svelte','Node.js','Python','Go','Ruby','Other'];

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [step, setStep]           = useState(1);
  const [deploying, setDeploying] = useState(false);
  const [form, setForm] = useState({ name:'', repoUrl:'', framework:'Next.js', branch:'main', buildCommand:'npm run build', outputDir:'dist' });

  const load = () => {
    projectsApi.list().then(r => setProjects(r.data.data)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const set = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const handleCreate = async () => {
    if (!form.name || !form.repoUrl) { toast.error('Name and repo URL are required'); return; }
    setDeploying(true);
    try {
      const { data } = await projectsApi.create(form);
      const project = data.data;
      // Trigger first deployment
      await deploymentsApi.trigger(project._id);
      toast.success(`${project.name} created and deploying!`);
      setProjects(p => [project, ...p]);
      setShowModal(false);
      setStep(1);
      setForm({ name:'', repoUrl:'', framework:'Next.js', branch:'main', buildCommand:'npm run build', outputDir:'dist' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
    } finally {
      setDeploying(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await projectsApi.delete(id);
      setProjects(p => p.filter(x => x._id !== id));
      toast.success('Project deleted');
    } catch {
      toast.error('Failed to delete project');
    }
  };

  const handleRedeploy = async (id) => {
    try {
      await deploymentsApi.trigger(id);
      toast.success('Redeployment triggered!');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to redeploy');
    }
  };

  if (loading) return <div style={{ display:'flex', justifyContent:'center', paddingTop:80 }}><Spinner size={32}/></div>;

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} project${projects.length !== 1 ? 's' : ''} deployed`}
        action={<Button onClick={() => setShowModal(true)}>＋ New Project</Button>}
      />

      {projects.length === 0 ? (
        <EmptyState icon="📦" title="No projects yet" subtitle="Create your first project to get started"
          action={<Button onClick={() => setShowModal(true)}>＋ New Project</Button>} />
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))', gap:16 }}>
          {projects.map(p => (
            <ProjectCard key={p._id} project={p}
              onDelete={() => handleDelete(p._id, p.name)}
              onRedeploy={() => handleRedeploy(p._id)} />
          ))}
        </div>
      )}

      {/* ── New Project Modal ── */}
      <Modal open={showModal} onClose={() => { setShowModal(false); setStep(1); }}
        title="New Project" subtitle="Import from GitHub and deploy in seconds">

        {/* Step indicators */}
        <div style={{ display:'flex', alignItems:'center', gap:0, marginBottom:24 }}>
          {['Configure','Settings','Deploy'].map((s,i) => (
            <React.Fragment key={s}>
              {i > 0 && <div style={{ flex:1, height:1, background: step > i ? 'var(--green)' : 'var(--border)', margin:'0 8px' }} />}
              <div style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, fontWeight:600,
                color: step === i+1 ? 'var(--text)' : step > i+1 ? 'var(--green)' : 'var(--text2)' }}>
                <div style={{
                  width:22, height:22, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize:11, fontWeight:700, flexShrink:0,
                  background: step > i+1 ? 'var(--green)' : step === i+1 ? 'var(--violet3)' : 'var(--bg4)',
                  color: step >= i+1 ? '#fff' : 'var(--text2)',
                  border: step <= i+1 ? '1px solid var(--border)' : 'none',
                }}>{step > i+1 ? '✓' : i+1}</div>
                {s}
              </div>
            </React.Fragment>
          ))}
        </div>

        {step === 1 && <>
          <Input label="Project Name" placeholder="my-awesome-app" value={form.name}
            onChange={e => set('name', e.target.value.toLowerCase().replace(/\s+/g,'-'))} mono />
          <Input label="GitHub Repository URL" placeholder="github.com/username/repo"
            value={form.repoUrl} onChange={e => set('repoUrl', e.target.value)} />
          <Button onClick={() => { if (!form.name || !form.repoUrl) { toast.error('Fill all fields'); return; } setStep(2); }}
            style={{ width:'100%', justifyContent:'center' }}>Continue →</Button>
        </>}

        {step === 2 && <>
          <Select label="Framework" value={form.framework} onChange={e => set('framework', e.target.value)}>
            {FRAMEWORKS.map(f => <option key={f}>{f}</option>)}
          </Select>
          <Input label="Branch" value={form.branch} onChange={e => set('branch', e.target.value)} />
          <Input label="Build Command" value={form.buildCommand} onChange={e => set('buildCommand', e.target.value)} mono />
          <Input label="Output Directory" value={form.outputDir} onChange={e => set('outputDir', e.target.value)} mono />
          <div style={{ display:'flex', gap:8 }}>
            <Button variant="ghost" onClick={() => setStep(1)} style={{ flex:1, justifyContent:'center' }}>Back</Button>
            <Button onClick={() => setStep(3)} style={{ flex:1, justifyContent:'center' }}>Continue →</Button>
          </div>
        </>}

        {step === 3 && <>
          <div style={{ background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'var(--r)', padding:16, marginBottom:16 }}>
            {[['Project', form.name || '—'],['Framework', form.framework],['Branch', form.branch],['Build', form.buildCommand]].map(([k,v]) => (
              <div key={k} style={{ display:'flex', justifyContent:'space-between', marginBottom:8, fontSize:13 }}>
                <span style={{ color:'var(--text2)' }}>{k}</span>
                <span style={{ fontFamily: k==='Project'||k==='Build' ? 'var(--mono)' : 'inherit', fontSize:12 }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <Button variant="ghost" onClick={() => setStep(2)} style={{ flex:1, justifyContent:'center' }}>Back</Button>
            <Button onClick={handleCreate} disabled={deploying} style={{ flex:1, justifyContent:'center' }}>
              {deploying ? 'Creating...' : '🚀 Deploy'}
            </Button>
          </div>
          {deploying && (
            <div style={{ background:'var(--bg4)', borderRadius:4, height:4, overflow:'hidden', marginTop:12 }}>
              <div style={{ height:'100%', borderRadius:4, background:'linear-gradient(90deg,var(--violet3),var(--violet))', width:'65%', transition:'width .4s' }} />
            </div>
          )}
        </>}
      </Modal>
    </div>
  );
}

function ProjectCard({ project: p, onDelete, onRedeploy }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background:'var(--bg3)', border:`1px solid ${hovered ? 'var(--border2)' : 'var(--border)'}`,
        borderRadius:'var(--r2)', padding:20, cursor:'pointer',
        transition:'all .2s', transform: hovered ? 'translateY(-2px)' : 'none',
        position:'relative', overflow:'hidden',
      }}>
      {/* Violet top accent on hover */}
      <div style={{
        position:'absolute', top:0, left:0, right:0, height:2,
        background:'linear-gradient(90deg,var(--violet3),var(--violet))',
        opacity: hovered ? 1 : 0, transition:'opacity .2s',
      }} />

      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
        <div>
          <div style={{ fontSize:15, fontWeight:700, marginBottom:4 }}>{p.name}</div>
          <div style={{ fontSize:12, color:'var(--text2)', fontFamily:'var(--mono)' }}>{p.repoUrl}</div>
        </div>
        <Badge status={p.lastStatus || 'idle'} />
      </div>

      <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:14 }}>
        <Chip>{p.framework}</Chip>
        <Chip>{p.branch}</Chip>
        <Chip>{p.deploymentCount || 0} deploys</Chip>
      </div>

      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', paddingTop:14, borderTop:'1px solid var(--border)' }}>
        <div style={{ fontSize:11, color:'var(--text2)' }}>
          {p.lastDeployedAt ? new Date(p.lastDeployedAt).toLocaleDateString() : 'Never deployed'}
        </div>
        <div style={{ display:'flex', gap:6 }}>
          {p.url && (
            <a href={`https://${p.url}`} target="_blank" rel="noreferrer">
              <Button variant="ghost" size="sm">↗</Button>
            </a>
          )}
          <Button variant="ghost" size="sm" onClick={onRedeploy}>↻</Button>
          <Button variant="danger" size="sm" onClick={onDelete}>✕</Button>
        </div>
      </div>
    </div>
  );
}
