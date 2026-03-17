// client/src/hooks/useDeploymentSocket.js
import { useEffect, useRef, useState, useCallback } from 'react';

const WS_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:5000';

const RECONNECT_DELAYS = [1000, 2000, 5000, 10000]; // ms

/**
 * useDeploymentSocket(deploymentId)
 *
 * Connects to the WebSocket server and subscribes to real-time
 * build logs for a specific deployment.
 *
 * Returns:
 *   logs      — array of { timestamp, level, message }
 *   status    — latest deployment status string
 *   connected — whether the WS is currently open
 *   clear     — reset logs and status
 */
export const useDeploymentSocket = (deploymentId) => {
  const [logs,      setLogs]      = useState([]);
  const [status,    setStatus]    = useState(null);
  const [connected, setConnected] = useState(false);

  const wsRef           = useRef(null);
  const retryCountRef   = useRef(0);
  const retryTimerRef   = useRef(null);
  const mountedRef      = useRef(true);
  const pingIntervalRef = useRef(null);

  const connect = useCallback(() => {
    if (!deploymentId || !mountedRef.current) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) { ws.close(); return; }
      retryCountRef.current = 0;
      setConnected(true);

      // Subscribe to this deployment's log stream
      ws.send(JSON.stringify({
        type:         'SUBSCRIBE_DEPLOYMENT',
        deploymentId,
      }));

      // Keepalive ping every 25s
      pingIntervalRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'PING' }));
        }
      }, 25000);
    };

    ws.onmessage = (event) => {
      if (!mountedRef.current) return;
      try {
        const msg = JSON.parse(event.data);

        if (msg.type === 'LOG_LINE') {
          setLogs(prev => [...prev, msg.line]);
        }

        if (msg.type === 'STATUS_CHANGE') {
          setStatus(msg.status);
          // Close connection once terminal state reached
          if (msg.status === 'ready' || msg.status === 'failed') {
            setTimeout(() => ws.close(1000, 'Build complete'), 2000);
          }
        }
      } catch {
        // Ignore malformed messages
      }
    };

    ws.onclose = (event) => {
      if (!mountedRef.current) return;
      setConnected(false);
      clearInterval(pingIntervalRef.current);

      // Normal close (build complete) — don't reconnect
      if (event.code === 1000) return;

      // Reconnect with backoff
      const delay = RECONNECT_DELAYS[Math.min(retryCountRef.current, RECONNECT_DELAYS.length - 1)];
      retryCountRef.current += 1;
      console.log(`[WS] Disconnected. Retrying in ${delay}ms...`);
      retryTimerRef.current = setTimeout(connect, delay);
    };

    ws.onerror = (err) => {
      console.error('[WS] Socket error', err);
      ws.close();
    };
  }, [deploymentId]);

  useEffect(() => {
    mountedRef.current = true;
    connect();

    return () => {
      mountedRef.current = false;
      clearInterval(pingIntervalRef.current);
      clearTimeout(retryTimerRef.current);
      wsRef.current?.close(1000, 'Component unmounted');
    };
  }, [connect]);

  const clear = useCallback(() => {
    setLogs([]);
    setStatus(null);
  }, []);

  return { logs, status, connected, clear };
};
