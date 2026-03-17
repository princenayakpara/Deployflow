# DeployFlow — Backend

Full-stack deployment platform backend built with Node.js, Express, MongoDB, WebSocket, Google OAuth, and Nodemailer.

---

## Project Structure

```
server/
├── index.js                  ← HTTP + WebSocket server entry point
├── app.js                    ← Express app (middleware, routes, error handler)
├── config/
│   ├── db.js                 ← MongoDB connection
│   ├── passport.js           ← Google OAuth 2.0 strategy
│   ├── nodemailer.js         ← Email transporter (Ethereal in dev)
│   └── websocket.js          ← WebSocket server + broadcast helpers
├── models/
│   ├── User.js               ← googleId, email, name, avatar, refreshTokens[]
│   ├── Project.js            ← repoUrl, framework, branch, envVariables[]
│   ├── Deployment.js         ← status pipeline, buildLogs[], timings
│   └── Domain.js             ← domain, ssl, verificationToken
├── controllers/
│   ├── authController.js     ← Google callback, register, login, refresh, logout
│   ├── projectController.js  ← CRUD + stats
│   ├── deployController.js   ← trigger, logs, rollback, delete
│   └── domainController.js   ← CRUD + DNS verify
├── routes/
│   ├── authRoutes.js
│   ├── projectRoutes.js
│   ├── deployRoutes.js
│   └── domainRoutes.js
├── middleware/
│   ├── authMiddleware.js     ← JWT protect + optionalAuth
│   └── rateLimiter.js        ← auth (20/15min), api (120/min), deploy (1/10s)
└── utils/
    ├── jwtUtils.js           ← signAccessToken, signRefreshToken, signTokenPair
    ├── emailTemplates.js     ← welcome, deploySuccess, deployFailure HTML emails
    └── mockBuilder.js        ← full async pipeline: queued→building→ready + WS logs

client-src/                   ← Drop these into client/src/
├── api.js                    ← Axios + auto-refresh interceptor
├── AuthContext.jsx            ← JWT state, Google OAuth callback, session hydration
├── useDeploymentSocket.js    ← WebSocket hook (reconnect, log streaming)
└── PrivateRoute.jsx           ← Protected route wrapper
```

---

## Quick Start

### 1. Install dependencies

```bash
cd server
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Fill in MONGODB_URI, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
# JWT_SECRET, JWT_REFRESH_SECRET, EMAIL_USER, EMAIL_PASS
```

### 3. Google OAuth setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project → Enable **Google+ API**
3. OAuth 2.0 credentials → Authorized redirect URIs:
   - `http://localhost:5000/auth/google/callback`
4. Copy **Client ID** and **Client Secret** to `.env`

### 4. Run the server

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

Server starts on `http://localhost:5000`  
WebSocket on `ws://localhost:5000`

---

## API Reference

### Auth  `POST /auth/...`

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET  | `/auth/google` | — | Redirect to Google OAuth |
| GET  | `/auth/google/callback` | — | OAuth callback → redirect with JWTs |
| POST | `/auth/register` | — | Email/password registration |
| POST | `/auth/login` | — | Email/password login |
| POST | `/auth/refresh` | — | Rotate refresh token |
| POST | `/auth/logout` | ✓ | Revoke current refresh token |
| POST | `/auth/logout-all` | ✓ | Revoke all devices |
| GET  | `/auth/me` | ✓ | Current user profile |

### Projects  `Bearer /api/projects`

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/api/projects` | List all (paginated) |
| POST   | `/api/projects` | Create project |
| GET    | `/api/projects/:id` | Get with recent deploys + domains |
| PATCH  | `/api/projects/:id` | Update config |
| DELETE | `/api/projects/:id` | Delete + cascade |
| GET    | `/api/projects/:id/stats` | Success rate, avg build time |

### Deployments  `Bearer /api/deployments`

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/api/deployments` | List (filter by projectId, status) |
| POST   | `/api/deployments` | Trigger new deployment |
| GET    | `/api/deployments/:id` | Full deployment detail |
| GET    | `/api/deployments/:id/logs` | REST log fallback |
| POST   | `/api/deployments/:id/rollback` | Re-deploy from commit |
| DELETE | `/api/deployments/:id` | Remove (not in-progress) |

### Domains  `Bearer /api/domains`

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/api/domains` | List domains |
| POST   | `/api/domains` | Add domain |
| GET    | `/api/domains/:id` | Single domain |
| PATCH  | `/api/domains/:id` | Reassign to project |
| DELETE | `/api/domains/:id` | Remove |
| POST   | `/api/domains/:id/verify` | Trigger DNS check |

---

## WebSocket Protocol

Connect to `ws://localhost:5000` then send:

```json
{ "type": "SUBSCRIBE_DEPLOYMENT", "deploymentId": "<id>" }
```

You will receive:

```json
{ "type": "LOG_LINE", "deploymentId": "...", "line": { "timestamp": "...", "level": "info", "message": "Installing dependencies..." } }
{ "type": "STATUS_CHANGE", "deploymentId": "...", "status": "building" }
{ "type": "STATUS_CHANGE", "deploymentId": "...", "status": "ready" }
```

Use the `useDeploymentSocket` React hook — it handles subscribe, reconnect, and cleanup automatically.

---

## Mock Build Pipeline

**Timings** (configurable in `.env`):

| Stage | Duration | Env var |
|-------|----------|---------|
| Queued | 5s | `MOCK_QUEUED_DURATION` |
| Building | 15s | `MOCK_BUILDING_DURATION` |
| Ready / Failed | instant | — |

Framework-specific log sets: Next.js, React, Node.js, Python. Falls back to a generic set for Go, Ruby, Vue, etc.

---

## Email Notifications

| Trigger | Template |
|---------|----------|
| New user registers / Google OAuth | Welcome email |
| Deployment reaches `ready` | Deploy success + live URL |
| Deployment reaches `failed` | Deploy failure + log link |

In development, Nodemailer falls back to **Ethereal** (fake SMTP — no real emails sent). The preview URL is printed to the console.

---

## Security Notes

- Access tokens: **15-minute** TTL, in-memory only on the client
- Refresh tokens: **7-day** TTL, stored in `sessionStorage` (not `localStorage`)
- Refresh token rotation: old token invalidated on every refresh
- Reuse detection: if a used token is presented, all tokens for that user are cleared
- Rate limiting: auth (20 req/15min), API (120 req/min), deploy trigger (1 req/10s per user)
- Helmet security headers on all responses
- CORS restricted to `CLIENT_URL`
