# 🚀 Deployflow

> A streamlined **CI/CD pipeline automation framework** designed for rapid deployment and efficient environment management for full-stack applications.

[![GitHub repo](https://img.shields.io/badge/GitHub-Deployflow-blue?logo=github)](https://github.com/princenayakpara/Deployflow)
[![Backend](https://img.shields.io/badge/Backend-Render-46E3B7?logo=render)](https://deployflow-backend.onrender.com)
[![Frontend](https://img.shields.io/badge/Frontend-Vercel-black?logo=vercel)](https://client-omega-olive-79.vercel.app)
![Language](https://img.shields.io/badge/JavaScript-75.7%25-yellow?logo=javascript)
![Status](https://img.shields.io/badge/Status-Active-brightgreen)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## 🌐 Live Demo

| Service | URL |
|---------|-----|
| 🖥️ Frontend | [client-omega-olive-79.vercel.app](https://client-omega-olive-79.vercel.app) |
| ⚙️ Backend API | [deployflow-backend.onrender.com](https://deployflow-backend.onrender.com) |

---

## 📖 Overview

**Deployflow** is a full-stack web application that automates CI/CD workflows and simplifies deployment pipeline management. It enables developers to rapidly spin up, configure, and manage deployment environments — all from a clean, intuitive interface. Built with Node.js on the backend and deployed via Render + Vercel, Deployflow is production-ready out of the box.

---

## ✨ Features

- 🔐 **Authentication** — JWT-based login with Google OAuth 2.0 support
- ♻️ **Session Management** — Secure refresh token and session handling
- 🚀 **CI/CD Automation** — Streamlined pipeline configuration and deployment triggers
- 🌍 **Environment Management** — Manage environment variables across staging and production
- 📦 **Monorepo Structure** — Cleanly separated frontend and backend in a single repo
- ⚙️ **Render-Ready** — Pre-configured `render.yaml` for one-click backend deployment
- 🎨 **Landing Page** — Built-in HTML landing page (`deployflow-landing.html`)
- 🔒 **Secure by Default** — Auto-generated JWT secrets, session secrets, and environment sync

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js / HTML / CSS |
| Backend | Node.js / Express.js |
| Database | MongoDB |
| Authentication | JWT + Google OAuth 2.0 |
| Deployment (Backend) | Render |
| Deployment (Frontend) | Vercel |
| Config | render.yaml |

---

## 📁 Project Structure

```
Deployflow/
├── deployflow-backend/
│   └── server/               # Express.js backend
│       ├── routes/           # API routes
│       ├── controllers/      # Business logic
│       ├── models/           # Mongoose schemas
│       ├── middleware/       # Auth, validation
│       └── index.js          # Entry point
├── deployflow-frontend/      # React frontend
│   ├── src/
│   │   ├── components/       # UI components
│   │   ├── pages/            # Route pages
│   │   └── App.js
│   └── package.json
├── deployflow-landing.html   # Static landing page
├── render.yaml               # Render deployment config
├── .gitignore
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites

- Node.js `v18+`
- npm or yarn
- MongoDB instance (local or Atlas)
- Google OAuth credentials ([console.cloud.google.com](https://console.cloud.google.com))

### 1. Clone the Repository

```bash
git clone https://github.com/princenayakpara/Deployflow.git
cd Deployflow
```

### 2. Set Up the Backend

```bash
cd deployflow-backend/server
npm install
```

Create a `.env` file inside `deployflow-backend/server/`:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=your_mongodb_connection_string

# JWT
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_jwt_refresh_secret
SESSION_SECRET=your_session_secret

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/auth/google/callback

# Frontend URL
CLIENT_URL=http://localhost:3000
```

Start the backend:

```bash
npm start
```

### 3. Set Up the Frontend

```bash
cd ../../deployflow-frontend
npm install
```

Create a `.env` file:

```env
REACT_APP_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm start
```

The app will be available at `http://localhost:3000`.

---

## 🚢 Deployment

### Backend — Render

The repo includes a pre-configured `render.yaml`. Simply connect your GitHub repo to [Render](https://render.com) and it will auto-deploy the backend with all required environment variables.

Key config from `render.yaml`:

```yaml
services:
  - type: web
    name: deployflow-backend
    runtime: node
    rootDir: deployflow-backend/server
    buildCommand: npm install
    startCommand: npm start
```

Set the following secrets manually in Render's dashboard (marked `sync: false`):
- `MONGODB_URI`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

### Frontend — Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy from deployflow-frontend/
cd deployflow-frontend
vercel --prod
```

Or connect the repo directly via [vercel.com](https://vercel.com) and set `deployflow-frontend` as the root directory.

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check |
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Login with email & password |
| POST | `/auth/refresh` | Refresh access token |
| GET | `/auth/google` | Initiate Google OAuth |
| GET | `/auth/google/callback` | Google OAuth callback |
| POST | `/auth/logout` | Logout and clear session |

> Additional endpoints may vary. Check `deployflow-backend/server/routes/` for the full list.

---

## 🔐 Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `NODE_ENV` | ✅ | Environment (`development` / `production`) |
| `PORT` | ✅ | Server port |
| `MONGODB_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Access token secret |
| `JWT_REFRESH_SECRET` | ✅ | Refresh token secret |
| `SESSION_SECRET` | ✅ | Express session secret |
| `CLIENT_URL` | ✅ | Frontend URL (for CORS) |
| `GOOGLE_CLIENT_ID` | ✅ | Google OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | ✅ | Google OAuth Client Secret |
| `GOOGLE_CALLBACK_URL` | ✅ | OAuth redirect URI |

---

## 📸 Screenshots

> _Add screenshots of the landing page, dashboard, and pipeline views here._

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository
2. Create a new branch: `git checkout -b feature/your-feature-name`
3. Commit your changes: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin feature/your-feature-name`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

## 👨‍💻 Author

**Prince Nayakpara**

- 📧 [prince.nayakpara.cg@gmail.com](mailto:prince.nayakpara.cg@gmail.com)
- 📞 +91 94099 66883
- 📍 Morbi, Gujarat, India
- 🐙 [github.com/princenayakpara](https://github.com/princenayakpara)

---

> ⭐ If you found this project helpful, please give it a star on GitHub!
