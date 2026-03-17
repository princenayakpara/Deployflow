const { WebSocketServer, OPEN } = require('ws');

let wss = null;

// Map: deploymentId → Set of WebSocket clients
const deploymentClients = new Map();

/**
 * Attach WebSocket server to an existing HTTP server.
 * All deployment log streaming goes through here.
 */
const initWebSocket = (httpServer) => {
  wss = new WebSocketServer({ server: httpServer });

  wss.on('connection', (ws, req) => {
    console.log('[WS] Client connected');

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());

        // ── Subscribe to a deployment's log stream ─────────
        if (msg.type === 'SUBSCRIBE_DEPLOYMENT') {
          const { deploymentId } = msg;
          if (!deploymentId) return;

          ws.deploymentId = deploymentId;

          if (!deploymentClients.has(deploymentId)) {
            deploymentClients.set(deploymentId, new Set());
          }
          deploymentClients.get(deploymentId).add(ws);

          ws.send(JSON.stringify({
            type:    'SUBSCRIBED',
            deploymentId,
            message: 'Subscribed to deployment logs',
          }));

          console.log(`[WS] Subscribed to deployment ${deploymentId}`);
        }

        // ── Ping / keepalive ───────────────────────────────
        if (msg.type === 'PING') {
          ws.send(JSON.stringify({ type: 'PONG', ts: Date.now() }));
        }

      } catch {
        // Ignore malformed messages
      }
    });

    ws.on('close', () => {
      if (ws.deploymentId) {
        const clients = deploymentClients.get(ws.deploymentId);
        if (clients) {
          clients.delete(ws);
          if (clients.size === 0) deploymentClients.delete(ws.deploymentId);
        }
      }
      console.log('[WS] Client disconnected');
    });

    ws.on('error', (err) => {
      console.error('[WS] Socket error:', err.message);
    });
  });

  console.log('✅ WebSocket server attached');
};

/**
 * Broadcast a log line to all clients watching a deployment.
 * @param {string} deploymentId
 * @param {object} payload   { type, line, timestamp, level }
 */
const broadcastToDeployment = (deploymentId, payload) => {
  if (!wss) return;

  const clients = deploymentClients.get(deploymentId);
  if (!clients || clients.size === 0) return;

  const data = JSON.stringify(payload);
  for (const ws of clients) {
    if (ws.readyState === OPEN) {
      ws.send(data);
    }
  }
};

/**
 * Get connected client count for a deployment.
 */
const getClientCount = (deploymentId) =>
  deploymentClients.get(deploymentId)?.size ?? 0;

module.exports = { initWebSocket, broadcastToDeployment, getClientCount };
