@echo off
echo.
echo  ============================================
echo   DeployFlow — Project Setup
echo  ============================================
echo.

:: ── Check Node.js ────────────────────────────────────────
node -v >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Download from https://nodejs.org
  pause
  exit /b 1
)
echo [OK] Node.js found: 
node -v

:: ── Install backend deps ──────────────────────────────────
echo.
echo [1/4] Installing backend dependencies...
cd /d "%~dp0server"
if not exist package.json (
  echo [ERROR] server\package.json not found. Make sure you're in the right folder.
  pause
  exit /b 1
)
call npm install
if errorlevel 1 ( echo [ERROR] Backend npm install failed. & pause & exit /b 1 )
echo [OK] Backend dependencies installed.

:: ── Copy backend .env ─────────────────────────────────────
if not exist .env (
  echo.
  echo [2/4] Creating server\.env from .env.example...
  copy .env.example .env
  echo [OK] server\.env created — EDIT THIS FILE before running!
) else (
  echo [2/4] server\.env already exists, skipping.
)

:: ── Install frontend deps ─────────────────────────────────
echo.
echo [3/4] Installing frontend dependencies...
cd /d "%~dp0client"
if not exist package.json (
  echo [ERROR] client\package.json not found.
  pause
  exit /b 1
)
call npm install
if errorlevel 1 ( echo [ERROR] Frontend npm install failed. & pause & exit /b 1 )
echo [OK] Frontend dependencies installed.

:: ── Copy frontend .env ────────────────────────────────────
if not exist .env (
  echo.
  echo [4/4] Creating client\.env from .env.example...
  copy .env.example .env
  echo [OK] client\.env created.
) else (
  echo [4/4] client\.env already exists, skipping.
)

:: ── Done ─────────────────────────────────────────────────
echo.
echo  ============================================
echo   Setup complete!
echo  ============================================
echo.
echo  Next steps:
echo.
echo  1. Edit server\.env  (add MongoDB URI, JWT secrets, Google OAuth keys)
echo  2. Edit client\.env  (add REACT_APP_API_URL if needed)
echo.
echo  3. Start backend:
echo     cd server ^&^& npm run dev
echo.
echo  4. Start frontend (new terminal):
echo     cd client ^&^& npm start
echo.
echo  Frontend : http://localhost:3000
echo  Backend  : http://localhost:5000
echo  Health   : http://localhost:5000/health
echo.
pause
