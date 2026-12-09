# PulseWorks AI

[![CI](https://github.com/jagetheswaren/pulseworks-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/jagetheswaren/pulseworks-ai/actions/workflows/ci.yml)
[![Deploy Pages](https://github.com/jagetheswaren/pulseworks-ai/actions/workflows/pages.yml/badge.svg)](https://github.com/jagetheswaren/pulseworks-ai/actions/workflows/pages.yml)
[![Publish Packages](https://github.com/jagetheswaren/pulseworks-ai/actions/workflows/packages.yml/badge.svg)](https://github.com/jagetheswaren/pulseworks-ai/actions/workflows/packages.yml)
[![Release](https://img.shields.io/github/v/release/jagetheswaren/pulseworks-ai)](https://github.com/jagetheswaren/pulseworks-ai/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-111111.svg)](LICENSE)

**PulseWorks AI** is a secure, full-stack MERN team collaboration and intelligent task management platform with role-based access control (RBAC), real-time Socket.IO communication, cloud file attachments, and Gemini AI task summarization & document Q&A.

---

## Project Objectives

- Enable secure team authentication using bcrypt password hashing and `HttpOnly` JWT cookies.
- Enforce backend role-based access control (`admin` and `member`) across all protected routes and resources.
- Provide full task lifecycle management (CRUD, assignment, status tracking, priorities, due dates, search, filtering, sorting, and pagination).
- Support secure cloud attachments via Multer + Cloudinary with MIME, extension, magic-byte, and 5 MB size validation.
- Deliver server-side Gemini AI task summarization and grounded **Ask Your Documents** Q&A over extracted PDF text.
- Provide authenticated real-time messaging, presence, typing indicators, read receipts, notifications, and live workspace activity tracking via Socket.IO.

---

## Architecture

```mermaid
flowchart LR
    Users["Users (Desktop / Mobile)"] --> Vercel["Vercel (React + Vite Frontend)"]
    Vercel -->|Axios withCredentials| Render["Render (Express API /api/v1)"]
    Vercel -->|Socket.IO JWT Cookie| Render
    Render --> Mongo["MongoDB Atlas (pulseworks_ai)"]
    Render --> Cloudinary["Cloudinary CDN (PNG / JPG / PDF)"]
    Render --> Gemini["Google Gemini API (gemini-3.5-flash-lite)"]
```

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router DOM, Tailwind CSS, React Hook Form, Zod, Axios, Socket.IO Client, Recharts, Lucide React, date-fns |
| Backend | Node.js, Express.js, Mongoose, bcrypt, jsonwebtoken, cookie-parser, Zod, Multer, Cloudinary SDK, `@google/generative-ai`, `pdf-parse`, Socket.IO, Winston, Morgan |
| Security | Helmet, strict CORS allowlist, `express-rate-limit`, `express-mongo-sanitize`, CSRF origin check, `HttpOnly` cookies |
| Testing | Jest, Supertest, `mongodb-memory-server`, `socket.io-client` |

---

## Features

- **Authentication & Security:** Register, login, logout, silent session check, password change, bcrypt hashing (12 rounds), JWT stored in `HttpOnly` cookies (`SameSite=None; Secure` in production), Helmet headers, rate limiting, and Winston audit logging.
- **Role-Based Access Control (RBAC):** Enforced in backend middleware and controllers (`admin` vs `member`).
- **Task Management:** Full CRUD, title search, status/priority filters, priority-weighted & date sorting, pagination, and aggregated dashboard analytics.
- **Cloud Uploads:** Memory-buffered uploads validated by MIME type, extension, magic-byte signature, and 5 MB max size (`PNG`, `JPG`, `PDF`).
- **Gemini AI Integration:** Task summarization (`POST /api/v1/ai/tasks/:taskId/summarize`) and grounded **Ask Your Documents** Q&A (`POST /api/v1/ai/tasks/:taskId/ask-documents`), protected by dedicated AI rate limiting.
- **Real-Time Communication:** JWT cookie-authenticated Socket.IO connections, online/offline status, private messaging, typing indicators, read receipts, notifications, and live activity feed.

---

## Screenshots

| Login | Desktop Dashboard |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Task Detail, Cloudinary & Gemini AI | Mobile Dashboard (`375px`) |
|---|---|
| ![Task Detail AI](docs/screenshots/task-detail-ai.png) | ![Mobile Dashboard](docs/screenshots/mobile-dashboard.png) |

---

## Authentication Workflow

1. **Register / Login:** Credentials are validated with Zod (`POST /api/v1/auth/register` or `/login`). Passwords are verified via `bcrypt.compare`. Login always returns `"Invalid email or password"` on bad email or password, and blocks deactivated accounts (`403`).
2. **Cookie Issuance:** Backend signs a JWT and sets an `HttpOnly` cookie (`pw_token`), configured with `SameSite=Lax` in development and `SameSite=None; Secure` in production HTTPS.
3. **Session Restoration & Protected Routes:** Frontend restores session via `GET /api/v1/auth/session` (silent check) and protected APIs enforce `authenticateUser` (`401` if missing/expired/invalid) + `verifyCsrfOrigin` on state-changing requests.
4. **Logout:** `POST /api/v1/auth/logout` clears the cookie and disconnects the active Socket.IO session.

---

## Role-Based Access Control (RBAC)

| Capability | Admin | Member |
|---|---|---|
| Register / Login / Own Profile | Yes | Yes |
| View & Update Tasks | All workspace tasks | Assigned or created tasks only |
| Create Tasks | Yes (can assign anyone) | Yes (cannot assign to other users) |
| Assign Tasks & Delete Tasks | Yes | No (`403 Forbidden`) |
| Manage Users / Roles / Status | Yes (Primary Admin protected) | No (`403 Forbidden`) |
| Analytics & Activity Scope | Workspace-wide | Personal / authorized tasks |

---

## Cloud & AI Integrations

- **Cloudinary (`backend/src/controllers/uploadController.js`):** Files are buffered in memory via Multer (`5 MB` limit), verified against PNG/JPEG/PDF magic bytes, uploaded via `cloudinary.uploader.upload_stream` into `pulseworks-ai/tasks`, and deleted remotely on removal or task deletion. Only HTTPS URLs and metadata are stored in MongoDB.
- **Gemini AI (`backend/src/services/aiService.js`):** Uses `gemini-3.5-flash-lite` exclusively from the backend (`GEMINI_API_KEY` never enters the frontend bundle). PDF attachments have text extracted via `pdf-parse` (`Uint8Array.from`) during upload so **Ask Your Documents** answers using only grounded document excerpts and cites source filenames.

---

## Database Structure (`pulseworks_ai`)

- **`users` (`User`):** `name`, `email` (unique), `password` (bcrypt hash, `select: false`), `role` (`admin` | `member`), `isActive`, `isPrimaryAdmin`, `avatar`, `notificationPrefs`, timestamps.
- **`tasks` (`Task`):** `title` (3–120), `description`, `status` (`pending` | `in_progress` | `completed`), `priority` (`low` | `medium` | `high`), `dueDate`, `assignedTo` (ref `User`), `createdBy` (ref `User`), `attachments[]` (`url`, `publicId`, `resourceType`, `name`, `size`, `mimeType`, `extractedText`), `aiSummary`, timestamps. Indexed on `assignedTo`, `createdBy`, `status`, `priority`, `dueDate`, `createdAt`.
- **`notifications` (`Notification`):** `recipient`, `sender`, `title`, `message`, `type`, `relatedTask`, `isRead`, timestamps. Indexed on `(recipient, createdAt)`.
- **`messages` (`Message`):** `conversationId` (sorted user pair), `sender`, `receiver`, `content`, `isRead`, timestamps. Indexed on `(conversationId, createdAt)` and `(receiver, isRead)`.
- **`activitylogs` (`ActivityLog`):** `user`, `action`, `description`, `entityType`, `entityId`, `metadata`, `timestamp`. Indexed on `timestamp` and `(user, timestamp)`.

---

## Project Structure

```text
pulseworks-ai/
├── docs/screenshots/       # Verified UI screenshots
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── components/     # Reusable Flat UI primitives & domain components
│   │   ├── context/        # AuthContext & SocketContext
│   │   ├── layouts/        # AuthLayout & AppLayout (sidebar, topbar, mobile nav)
│   │   ├── pages/          # Lazy-loaded pages (16 routes)
│   │   ├── routes/         # ProtectedRoute, AdminRoute, PublicOnlyRoute
│   │   ├── services/       # Axios client (withCredentials) & API endpoints
│   │   ├── styles/         # Tailwind & base CSS
│   │   ├── utils/          # Date formatters & constants
│   │   └── validations/    # Zod form schemas
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── config/         # Env, MongoDB, Cloudinary configuration
│   │   ├── controllers/    # Auth, Users, Tasks, Uploads, AI, Notifications, Chat, Activity
│   │   ├── middleware/     # Auth/RBAC, Zod validation, Multer, Rate limiters, Error handler
│   │   ├── models/         # User, Task, Notification, Message, ActivityLog
│   │   ├── routes/         # Express /api/v1/* routers
│   │   ├── services/       # Activity, Notification, Gemini AI services
│   │   ├── sockets/        # Authenticated Socket.IO server
│   │   ├── utils/          # Winston logger, ApiError, ApiResponse, seed script
│   │   ├── validators/     # Backend Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/              # Jest + Supertest + mongodb-memory-server integration suite
│   ├── .env.example
│   └── package.json
├── render.yaml             # Render backend deployment blueprint
├── .gitignore
└── README.md
```

---

## Local Setup & Installation

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
```

Configure `backend/.env`:
- `MONGO_URI=mongodb://127.0.0.1:27017/pulseworks_ai`
- `JWT_SECRET=<random-secret>`
- `CLIENT_URL=http://localhost:5173`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `GEMINI_API_KEY`

Seed sample development accounts & tasks (for local testing only; change passwords in production):
```bash
npm run seed
```
Demo credentials created by seed script:
- **Admin:** `admin@pulseworks.ai` / `Admin@1234`
- **Member:** `priya@pulseworks.ai` / `Member@1234`

Run backend server:
```bash
npm run dev
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Testing & Verification

Run backend automated Jest + Supertest tests (uses `mongodb-memory-server`):

```bash
cd backend
npm test
```

Verify frontend production build:

```bash
cd frontend
npm run build
```

---

## Deployment Instructions (MongoDB Atlas + Render + Vercel)

1. **MongoDB Atlas:** Create a cluster and `pulseworks_ai` database, create a database user, restrict network access, and copy the SRV URI.
2. **Backend (Render):**
   - Connect `jagetheswaren/pulseworks-ai` using `render.yaml` (`rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/v1/health`).
   - Configure environment variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `GEMINI_API_KEY`, `SYSTEM_BANNER=PulseWorks AI | production`.
3. **Frontend (Vercel):**
   - Import `jagetheswaren/pulseworks-ai`, set **Root Directory** to `frontend` (`frontend/vercel.json` handles SPA rewrites).
   - Configure environment variables: `VITE_API_URL=https://<render-service>.onrender.com/api/v1` and `VITE_SOCKET_URL=https://<render-service>.onrender.com`.
4. **Connect & Verify:** Set Render `CLIENT_URL` to your exact Vercel HTTPS origin (`https://<app>.vercel.app`), redeploy Render if needed, and verify `/api/v1/health`, login/cookies, Socket.IO, Cloudinary uploads, and Gemini AI in Chrome.

---

## API Reference (`/api/v1`)

| Module | Method & Endpoint | Access | Description |
|---|---|---|---|
| System | `GET /health` | Public | Health check, banner, integration readiness |
| Auth | `POST /auth/register` | Public | Register member account, sets HttpOnly cookie |
| Auth | `POST /auth/login` | Public | Authenticate user, sets HttpOnly cookie |
| Auth | `POST /auth/logout` | Public/Auth | Clears authentication cookie |
| Auth | `GET /auth/session` | Public | Silent session check (`authenticated: boolean`) |
| Auth | `GET /auth/me` | Authenticated | Get logged-in user (`401` if unauthenticated) |
| Auth | `PATCH /auth/password` | Authenticated | Change password |
| Users | `GET /users/directory` | Authenticated | Active team directory |
| Users | `PATCH /users/me` | Authenticated | Update own profile & notification prefs |
| Users | `GET /users` | Admin | List all users with task counts |
| Users | `GET /users/:id` | Admin / Self | Get user profile |
| Users | `PATCH /users/:id/role` | Admin | Update user role (`admin` / `member`) |
| Users | `PATCH /users/:id/status` | Admin | Activate or deactivate user |
| Users | `GET /users/:id/tasks` | Admin | Get tasks assigned to user |
| Tasks | `POST /tasks` | Authenticated | Create a task |
| Tasks | `GET /tasks` | Authenticated | List tasks (search, filter, sort, paginate) |
| Tasks | `GET /tasks/stats` | Authenticated | Dashboard & analytics aggregations |
| Tasks | `GET /tasks/assigned` | Authenticated | Tasks assigned to current user |
| Tasks | `GET /tasks/:id` | Authorized | View single task |
| Tasks | `PATCH /tasks/:id` | Authorized | Update task |
| Tasks | `DELETE /tasks/:id` | Admin | Delete task & cleanup attachments |
| Tasks | `POST /tasks/:id/assign` | Admin | Assign task to member |
| Uploads | `POST /uploads/task/:taskId` | Authorized | Upload PNG/JPG/PDF (max 5 MB) to Cloudinary |
| Uploads | `DELETE /uploads/:attachmentId` | Authorized | Remove attachment |
| AI | `POST /ai/tasks/:taskId/summarize` | Authorized | Generate Gemini AI task summary |
| AI | `POST /ai/tasks/:taskId/ask-documents` | Authorized | Ask grounded questions on PDF attachments |
| Notifications | `GET /notifications` | Authenticated | List notifications & unread count |
| Notifications | `PATCH /notifications/:id/read` | Authenticated | Mark notification as read |
| Notifications | `PATCH /notifications/read-all` | Authenticated | Mark all notifications as read |
| Chat | `GET /chat/conversations` | Authenticated | List team conversations & unread counts |
| Chat | `GET /chat/:conversationId/messages` | Participant | Load message history |
| Chat | `POST /chat/:conversationId/messages` | Participant | Send message |
| Activity | `GET /activity` | Authenticated | Role-scoped workspace activity feed |

---

## Docker & GitHub Packages

Run the entire stack (MongoDB, Express API, and Nginx-served React frontend) with Docker Compose:

```bash
docker compose up --build
```

Prebuilt container images are published to **GitHub Packages (GHCR)** via `.github/workflows/packages.yml`:
- `ghcr.io/jagetheswaren/pulseworks-ai-backend:latest`
- `ghcr.io/jagetheswaren/pulseworks-ai-frontend:latest`

---

## Contributing, Security & License

- **Contributor:** [@jagetheswaren](https://github.com/jagetheswaren) (attributed on all commits authored with `Jagetheswaren <jagetheswaren@gmail.com>`; the initial 4 setup commits used local Git author `PulseWorks AI Developer <dev@pulseworks.ai>`, preserved truthfully in Git history)
- **Contributing Guide:** See [CONTRIBUTING.md](CONTRIBUTING.md)
- **Security Policy:** See [SECURITY.md](SECURITY.md)
- **License:** [MIT License](LICENSE)

---

## Deployment Status & Live URLs

| Service | Status | URL / Target |
|---|---|---|
| **GitHub Repository** | ✅ Live | https://github.com/jagetheswaren/pulseworks-ai (`main`) |
| **Render Backend API** | ✅ Live & Verified (`200 OK`) | https://pulseworks-ai-backend-btjl.onrender.com |
| **Backend Health Check** | ✅ Live & Verified (`200 OK`) | https://pulseworks-ai-backend-btjl.onrender.com/api/v1/health |
| **MongoDB Atlas** | ✅ Connected & Verified | Project `pulseworks-AI` / Cluster `intellireview-cluster` / DB `pulseworks_ai` |
| **Vercel Frontend** | ✅ Live & Verified (`200 OK`) | https://pulseworks-ai-eight.vercel.app |
| **GitHub Pages (Public Frontend)** | ✅ Live & Verified (`200 OK`) | https://jagetheswaren.github.io/pulseworks-ai/ |
| **GitHub Release** | ✅ Published | https://github.com/jagetheswaren/pulseworks-ai/releases/tag/v1.0.0 |
| **GitHub Packages (GHCR)** | ✅ Published (`200 OK`) | `ghcr.io/jagetheswaren/pulseworks-ai-{backend,frontend}:latest` |
