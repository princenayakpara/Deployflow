import React, { useEffect, useState, useRef } from 'react';
import toast from 'react-hot-toast';
import { deploymentsApi } from '../utils/api';
import { Badge, Button, PageHeader, Chip, Spinner } from '../components/UI';
import { useDeploymentSocket } from '../hooks/useDeploymentSocket';

export default function Deployments() {
  const [deployments, setDeployments] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [selected,    setSelected]    = useState(null);

  useEffect(() => {
    deploymentsApi.list({ limit: 50 })
      .then(r => setDeployments(r.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ display:'flex', justifyContent:'center', paddingTop:80 }}><Spinner size={32}/></div>;

  return (
    <div>
      {selected ? (
        <DeploymentDetail
          deployment={selected}
          onBack={() => setSelected(null)}
        />
      ) : (
        <>
          <PageHeader title="Deployments" subtitle={`${deployments.length} total`} />
          {deployments.length === 0 ? (
            <div style={{ textAlign:'center', paddingTop:60, color:'var(--text2)' }}>No deployments yet</div>
          ) : (
            <div style={{ overflow:'auto', borderRadius:'var(--r2)', border:'1px solid var(--border)' }}>
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ background:'var(--bg2)' }}>
                    {['Project','Commit','Message','Branch','Status','Time',''].map(h => (
                      <th key={h} style={{ fontSize:11, fontWeight:600, color:'var(--text2)', letterSpacing:.5, textTransform:'uppercase', padding:'12px 16px', textAlign:'left', borderBottom:'1px solid var(--border)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {deployments.map(d => (
                    <tr key={d._id} style={{ cursor:'pointer' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.02)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding:'12px 16px', fontSize:13, fontWeight:500 }}>
                        {d.projectId?.name || '—'}
                      </td>
                      <td style={{ padding:'12px 16px' }}>
                        <span style={{ fontFamily:'var(--mono)', fontSize:12, color:'var(--text2)' }}>
                          {d.commitHash?.slice(0,7) || '—'}
                        </span>
                      </td>
                      <td style={{ padding:'12px 16px', fontSize:13, color:'var(--text2)', maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                        {d.commitMessage || '—'}
                      </td>
                      <td style={{ padding:'12px 16px' }}><Chip>{d.branch}</Chip></td>
                      <td style={{ padding:'12px 16px' }}><Badge status={d.status} /></td>
                      <td style={{ padding:'12px 16px', fontSize:12, color:'var(--text2)' }}>
                        {new Date(d.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ padding:'12px 16px' }}>
                        <Button variant="ghost" size="sm" onClick={() => setSelected(d)}>
                          View logs
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function DeploymentDetail({ deployment: initial, onBack }) {
  const [deployment, setDeployment] = useState(initial);
  const { logs, status, connected }  = useDeploymentSocket(
    ['queued','building'].includes(initial.status) ? initial._id : null
  );
  const [restLogs, setRestLogs] = useState([]);
  const logRef = useRef(null);

  // For finished deployments, load logs via REST
  useEffect(() => {
    if (!['queued','building'].includes(initial.status)) {
      deploymentsApi.logs(initial._id).then(r => setRestLogs(r.data.data.logs));
    }
  }, [initial]);

  // Keep status in sync from WebSocket
  useEffect(() => {
    if (status) setDeployment(p => ({ ...p, status }));
  }, [status]);

  // Auto-scroll logs
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs, restLogs]);

  const displayLogs = logs.length > 0 ? logs : restLogs;
  const isLive      = ['queued','building'].includes(deployment.status);

  const stageStatus = (stage) => {
    const s = deployment.status;
    if (stage === 'queued')   return s === 'queued' ? 'active' : 'done';
    if (stage === 'building') return s === 'queued' ? 'pending' : s === 'building' ? 'active' : 'done';
    if (stage === 'ready')    return s === 'ready' ? 'done' : s === 'failed' ? 'failed' : 'pending';
    return 'pending';
  };

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:24 }}>
        <Button variant="ghost" size="sm" onClick={onBack}>← Back</Button>
        <span style={{ fontSize:15, fontWeight:700 }}>{initial.projectId?.name || 'Deployment'}</span>
        <span style={{ fontFamily:'var(--mono)', fontSize:12, background:'var(--bg4)', padding:'2px 8px', borderRadius:6, border:'1px solid var(--border)' }}>
          #{initial.commitHash?.slice(0,7) || '—'}
        </span>
        <Badge status={deployment.status} />
        {isLive && connected && (
          <span style={{ fontSize:11, color:'var(--yellow)', display:'flex', alignItems:'center', gap:4 }}>
            <span style={{ width:6, height:6, background:'var(--yellow)', borderRadius:'50%', animation:'pulse 1s infinite', display:'inline-block' }} />
            Live
          </span>
        )}
      </div>

      {/* Pipeline */}
      <div style={{ background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:'var(--r2)', padding:20, marginBottom:20 }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:0, marginBottom:20 }}>
          {['Queued','Building','Ready'].map((s,i) => {
            const st = stageStatus(s.toLowerCase());
            return (
              <React.Fragment key={s}>
                {i > 0 && <div style={{ flex:'0 0 60px', height:2, background: stageStatus(['queued','building','ready'][i-1]) === 'done' ? 'var(--green)' : 'var(--border)', margin:'0 0 18px' }} />}
                <div style={{ textAlign:'center' }}>
                  <div style={{
                    width:36, height:36, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
                    margin:'0 auto 6px', fontSize:14, transition:'all .4s',
                    background: st==='done' ? 'rgba(34,197,94,.2)' : st==='active' ? 'rgba(234,179,8,.15)' : 'var(--bg4)',
                    border: `2px solid ${st==='done' ? 'var(--green)' : st==='active' ? 'var(--yellow)' : 'var(--border)'}`,
                    color: st==='done' ? 'var(--green)' : st==='active' ? 'var(--yellow)' : 'var(--text2)',
                  }}>
                    {st === 'done' ? '✓' : st === 'active' ? '⟳' : i+1}
                  </div>
                  <div style={{ fontSize:11, fontWeight:600, color: st==='done' ? 'var(--green)' : st==='active' ? 'var(--yellow)' : 'var(--text2)' }}>{s}</div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
        <div style={{ height:1, background:'var(--border)', marginBottom:16 }} />
        <div style={{ display:'flex', gap:32 }}>
          {[
            ['Branch',   initial.branch],
            ['Commit',   initial.commitHash?.slice(0,7) || '—'],
            ['Triggered', new Date(initial.createdAt).toLocaleString()],
            ['Duration',  initial.durationMs ? `${Math.round(initial.durationMs/1000)}s` : '—'],
          ].map(([k,v]) => (
            <div key={k}>
              <div style={{ fontSize:11, color:'var(--text2)', marginBottom:4 }}>{k}</div>
              <div style={{ fontSize:13, fontWeight:600, fontFamily: k==='Commit' ? 'var(--mono)' : 'inherit' }}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Log viewer */}
      <div style={{ background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:'var(--r2)', padding:20 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
          <div style={{ fontWeight:700 }}>Build Logs</div>
          <Button variant="ghost" size="sm" onClick={() => {
            navigator.clipboard.writeText(displayLogs.map(l => l.message).join('\n'));
            toast.success('Logs copied!');
          }}>Copy</Button>
        </div>
        <div ref={logRef} style={{
          background:'#080810', border:'1px solid var(--border)', borderRadius:'var(--r)',
          padding:16, fontFamily:'var(--mono)', fontSize:12, lineHeight:1.7,
          maxHeight:400, overflowY:'auto',
        }}>
          {displayLogs.length === 0 && isLive && (
            <div style={{ color:'#404055' }}>Waiting for build to start...</div>
          )}
          {displayLogs.map((l, i) => (
            <div key={i} style={{
              color: l.level==='success' ? '#22c55e' : l.level==='error' ? '#ef4444' : l.level==='warn' ? '#eab308' : l.level==='dim' ? '#404055' : '#7c6af7',
              marginBottom:1, whiteSpace:'pre-wrap',
            }}>
              <span style={{ color:'#4a4a6a', marginRight:8 }}>
                [{new Date(l.timestamp).toLocaleTimeString()}]
              </span>
              {l.message}
            </div>
          ))}
          {isLive && <div style={{ color:'#404055', animation:'pulse 1s infinite' }}>▌</div>}
        </div>
      </div>
    </div>
  );
}
