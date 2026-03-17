# DeployFlow — Frontend (React)

Full-stack deployment platform frontend built with React 18, React Router v6, Axios, and react-hot-toast.

---

## Project Structure

```
client/
├── public/
│   └── index.html
├── src/
│   ├── index.js              ← Entry point
│   ├── index.css             ← Global CSS variables + resets
│   ├── App.jsx               ← Router + route declarations
│   │
│   ├── context/
│   │   └── AuthContext.jsx   ← JWT state, Google OAuth, session hydration, auto-refresh
│   │
│   ├── utils/
│   │   └── api.js            ← Axios instance + Bearer token + auto-refresh interceptor
│   │
│   ├── hooks/
│   │   └── useDeploymentSocket.js  ← WebSocket hook (reconnect, log streaming)
│   │
│   ├── components/
│   │   ├── AppShell.jsx      ← Sidebar + topbar layout (uses React Router <Outlet>)
│   │   ├── AppShell.module.css
│   │   ├── PrivateRoute.jsx  ← Auth guard with loading spinner
│   │   └── UI.jsx            ← Badge, Button, Card, Input, Select, Modal, Chip, etc.
│   │
│   └── pages/
│       ├── Login.jsx         ← Google OAuth + email/password login
│       ├── AuthCallback.jsx  ← Handles Google OAuth redirect (?accessToken=...&refreshToken=...)
│       ├── Dashboard.jsx     ← Metric cards, recent deploys, project overview
│       ├── Projects.jsx      ← Project grid, 3-step create modal, redeploy, delete
│       ├── Deployments.jsx   ← Deployment table + real-time log viewer (WebSocket)
│       ├── Domains.jsx       ← Domain list, add modal, DNS instructions, verify
│       └── Settings.jsx      ← Profile, Security (tokens), Notifications, Advanced (env vars)
├── package.json
└── .env.example
```

---

## Quick Start

### 1. Install dependencies

```bash
cd client
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:
```
REACT_APP_API_URL=http://localhost:5000
REACT_APP_WS_URL=ws://localhost:5000
REACT_APP_GOOGLE_CLIENT_ID=your_google_client_id
```

### 3. Make sure backend is running

```bash
# In the server/ directory:
npm run dev
# → http://localhost:5000
```

### 4. Start the frontend

```bash
npm start
# → http://localhost:3000
```

The `proxy` field in `package.json` forwards unknown requests to `:5000` so you don't need CORS config in dev.

---

## Pages

| Route | Page | Description |
|-------|------|-------------|
| `/login` | Login | Google OAuth button + email/password form |
| `/auth/callback` | AuthCallback | Receives JWT tokens from Google OAuth redirect |
| `/dashboard` | Dashboard | Metric cards, recent activity, quick actions |
| `/projects` | Projects | Project cards, new project wizard (3 steps) |
| `/deployments` | Deployments | Table view + real-time log viewer |
| `/domains` | Domains | Custom domain management + SSL status |
| `/settings` | Settings | Profile, security, notifications, env vars |

---

## Key Architecture Decisions

### Token storage
- **Access token** — in memory only (JavaScript variable, never stored)
- **Refresh token** — `sessionStorage` (cleared on tab close, survives page refresh)
- This is the safest approach for SPAs — no XSS risk from localStorage

### Auto token refresh
`api.js` intercepts every 401 `TOKEN_EXPIRED` response, transparently refreshes the access token, queues concurrent requests, and replays them. You don't need to handle auth errors in individual pages.

### Google OAuth flow
1. User clicks "Continue with Google" → redirected to `http://localhost:5000/auth/google`
2. Google redirects back to `/auth/google/callback` on the backend
3. Backend redirects to `/auth/callback?accessToken=...&refreshToken=...` on the frontend
4. `AuthCallback.jsx` picks up the tokens, stores them, fetches `/auth/me`, redirects to dashboard

### Real-time deployment logs
`useDeploymentSocket.js` connects to the WebSocket server, subscribes to a deployment ID, streams log lines as they arrive, and auto-reconnects with exponential backoff. Only active (queued/building) deployments use WebSocket — finished deployments fetch logs via REST.

---

## Connecting Frontend to Backend

The frontend API calls are all in `src/utils/api.js`. Each section maps to a backend route:

```js
projectsApi.list()        // GET  /api/projects
projectsApi.create(data)  // POST /api/projects
deploymentsApi.trigger(id) // POST /api/deployments
domainsApi.add(data)      // POST /api/domains
authApi.login(data)       // POST /auth/login
```

All requests automatically include the `Authorization: Bearer <token>` header.

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `REACT_APP_API_URL` | Backend base URL | `http://localhost:5000` |
| `REACT_APP_WS_URL` | WebSocket URL | `ws://localhost:5000` |
| `REACT_APP_GOOGLE_CLIENT_ID` | Google OAuth client ID | — |
