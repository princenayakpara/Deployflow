import { useEffect, useRef, useState, useCallback } from 'react';

const WS_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:5000';
const RETRY_DELAYS = [1000, 2000, 5000, 10000];

export const useDeploymentSocket = (deploymentId) => {
  const [logs,      setLogs]      = useState([]);
  const [status,    setStatus]    = useState(null);
  const [connected, setConnected] = useState(false);

  const wsRef         = useRef(null);
  const retryRef      = useRef(0);
  const retryTimer    = useRef(null);
  const pingInterval  = useRef(null);
  const mounted       = useRef(true);

  const connect = useCallback(() => {
    if (!deploymentId || !mounted.current) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mounted.current) { ws.close(); return; }
      retryRef.current = 0;
      setConnected(true);
      ws.send(JSON.stringify({ type: 'SUBSCRIBE_DEPLOYMENT', deploymentId }));
      pingInterval.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN)
          ws.send(JSON.stringify({ type: 'PING' }));
      }, 25000);
    };

    ws.onmessage = ({ data }) => {
      if (!mounted.current) return;
      try {
        const msg = JSON.parse(data);
        if (msg.type === 'LOG_LINE')      setLogs(p => [...p, msg.line]);
        if (msg.type === 'STATUS_CHANGE') {
          setStatus(msg.status);
          if (msg.status === 'ready' || msg.status === 'failed')
            setTimeout(() => ws.close(1000, 'Build complete'), 2000);
        }
      } catch {}
    };

    ws.onclose = ({ code }) => {
      if (!mounted.current) return;
      setConnected(false);
      clearInterval(pingInterval.current);
      if (code === 1000) return;
      const delay = RETRY_DELAYS[Math.min(retryRef.current++, RETRY_DELAYS.length - 1)];
      retryTimer.current = setTimeout(connect, delay);
    };

    ws.onerror = () => ws.close();
  }, [deploymentId]);

  useEffect(() => {
    mounted.current = true;
    connect();
    return () => {
      mounted.current = false;
      clearInterval(pingInterval.current);
      clearTimeout(retryTimer.current);
      wsRef.current?.close(1000, 'Unmounted');
    };
  }, [connect]);

  const clear = useCallback(() => { setLogs([]); setStatus(null); }, []);

  return { logs, status, connected, clear };
};
