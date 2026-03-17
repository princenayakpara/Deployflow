import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectsApi, deploymentsApi } from '../utils/api';
import { Card, Badge, Button, Spinner } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  useAuth();
  const navigate  = useNavigate();
  const [projects,    setProjects]    = useState([]);
  const [deployments, setDeployments] = useState([]);
  const [loading,     setLoading]     = useState(true);

  useEffect(() => {
    Promise.all([
      projectsApi.list({ limit: 10 }),
      deploymentsApi.list({ limit: 6 }),
    ]).then(([pRes, dRes]) => {
      setProjects(pRes.data.data);
      setDeployments(dRes.data.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const totalReady    = projects.filter(p => p.lastStatus === 'ready').length;
  const totalBuilding = projects.filter(p => ['queued','building'].includes(p.lastStatus)).length;

  const metrics = [
    { label: 'Total Projects',   value: projects.length,   sub: 'all time',         icon: '📦', color: 'rgba(124,106,247,.15)' },
    { label: 'Active Deploys',   value: totalReady,        sub: `${totalBuilding} building`, icon: '⚡', color: 'rgba(34,197,94,.1)' },
    { label: 'Total Deploys',    value: deployments.length, sub: 'all projects',     icon: '⏱', color: 'rgba(59,130,246,.1)' },
    { label: 'Failed',           value: deployments.filter(d => d.status === 'failed').length, sub: 'need attention', icon: '⚠️', color: 'rgba(234,179,8,.1)' },
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}>
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div>
      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 28 }}>
        {metrics.map(m => (
          <div key={m.label} style={{
            background: 'var(--bg3)', border: '1px solid var(--border)',
            borderRadius: 'var(--r2)', padding: '16px 20px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: .5, marginBottom: 8 }}>
                {m.label}
              </div>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: m.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
                {m.icon}
              </div>
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: -1, lineHeight: 1 }}>{m.value}</div>
            <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 5 }}>{m.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
        {/* Recent deployments */}
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontWeight: 700 }}>Recent Deployments</div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/deployments')}>View all</Button>
          </div>
          {deployments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text2)', fontSize: 13 }}>No deployments yet</div>
          ) : (
            <div style={{ position: 'relative', paddingLeft: 20 }}>
              <div style={{ position: 'absolute', left: 5, top: 8, bottom: 0, width: 1, background: 'var(--border)' }} />
              {deployments.slice(0, 5).map(d => (
                <div key={d._id} style={{ position: 'relative', marginBottom: 14 }}>
                  <div style={{
                    position: 'absolute', left: -18, top: 3,
                    width: 8, height: 8, borderRadius: '50%',
                    background: d.status === 'ready' ? 'var(--green)' : d.status === 'failed' ? 'var(--red)' : 'var(--yellow)',
                    border: '2px solid var(--bg3)',
                  }} />
                  <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 2 }}>
                    {d.projectId?.name || 'Unknown'} · {new Date(d.createdAt).toLocaleDateString()}
                  </div>
                  <div style={{ fontSize: 13 }}>{d.commitMessage || `Deploy ${d.commitHash?.slice(0,7)}`}</div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Projects overview */}
        <Card>
          <div style={{ fontWeight: 700, marginBottom: 16 }}>Projects Overview</div>
          {projects.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text2)', fontSize: 13 }}>No projects yet</div>
          ) : (
            projects.slice(0, 5).map(p => (
              <div key={p._id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                marginBottom: 10, padding: '10px 12px',
                background: 'var(--bg2)', borderRadius: 'var(--r)', border: '1px solid var(--border)',
              }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text2)' }}>{p.framework} · {p.branch}</div>
                </div>
                <Badge status={p.lastStatus || 'idle'} />
              </div>
            ))
          )}
        </Card>
      </div>

      {/* Quick actions */}
      <Card>
        <div style={{ fontWeight: 700, marginBottom: 16 }}>Quick Actions</div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Button onClick={() => navigate('/projects')}>＋ New Project</Button>
          <Button variant="ghost" onClick={() => navigate('/domains')}>🌐 Add Domain</Button>
          <Button variant="ghost" onClick={() => navigate('/deployments')}>⚡ Deployments</Button>
          <Button variant="ghost" onClick={() => navigate('/settings')}>⚙ Settings</Button>
        </div>
      </Card>
    </div>
  );
}
