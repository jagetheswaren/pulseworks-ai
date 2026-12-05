# PulseWorks AI

**PulseWorks AI** is a secure, full-stack MERN team collaboration and intelligent task management platform with role-based access control (RBAC), real-time Socket.IO communication, cloud file attachments, and Gemini AI task summarization & document Q&A.

---

## Architecture

```text
React (Vite + Tailwind + Lazy Routes)
   │
   ├── Axios (withCredentials: true) ──► Express API (/api/v1) ──► MongoDB (Mongoose)
   │                                         │
   │                                         ├── Multer (5 MB, magic bytes) ──► Cloudinary CDN
   │                                         ├── Google Gemini API (server-side)
   │                                         └── Winston Audit Logger (console + logs/*.log)
   │
   └── socket.io-client (HttpOnly JWT cookie) ──► Socket.IO Server (presence, chat, alerts, feed)
```

---

## Features

- **Authentication & Security:** Register, login, logout, password change, bcrypt hashing (12 rounds), JWT stored in `HttpOnly` cookies (`SameSite=None; Secure` in production), Helmet HTTP headers, strict CORS allowlist with credentials, `express-mongo-sanitize`, rate limiting, CSRF origin verification, and centralized Winston audit logging.
- **Role-Based Access Control (RBAC):** Enforced on backend middleware and routes (`admin` vs `member`). Admins manage users, assign tasks, delete tasks, and view workspace analytics; Members manage their own or assigned tasks.
- **Task Management:** Full CRUD, search by title, filter by status/priority, sort by due date/priority/createdAt/updatedAt, pagination, and live dashboard statistics.
- **File Uploads (Cloudinary + Multer):** Memory-buffered uploads validated by MIME type, file extension, magic-byte file signature, and 5 MB max size (`PNG`, `JPG`, `PDF`).
- **Gemini AI Integration:** Server-side AI task summarization (`POST /api/v1/ai/tasks/:taskId/summarize`) and grounded **Ask Your Documents** Q&A over extracted PDF attachment text (`POST /api/v1/ai/tasks/:taskId/ask-documents`), protected by dedicated AI rate limiting.
- **Real-Time Communication (Socket.IO):** JWT cookie-authenticated socket handshake, online/offline presence, private 1-on-1 messaging with MongoDB persistence, typing indicators, read receipts, real-time notifications, and a live workspace activity feed.
- **Optimized Flat UI:** Clean flat design system built with Tailwind CSS, Poppins typography, and `React.lazy()` + `Suspense` route-based code splitting across desktop, tablet, and mobile viewports.

---

## Screenshots

| Login | Desktop Dashboard |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Task Detail, Cloudinary & Gemini AI | Mobile Dashboard (`375px`) |
|---|---|
| ![Task Detail AI](docs/screenshots/task-detail-ai.png) | ![Mobile Dashboard](docs/screenshots/mobile-dashboard.png) |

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
- `MONGO_URI` (local MongoDB or Atlas URI — e.g. `mongodb://127.0.0.1:27017/pulseworks_ai`)
- `JWT_SECRET` (strong random secret)
- `CLIENT_URL=http://localhost:5173`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `GEMINI_API_KEY`

Seed sample demo accounts & tasks (for development testing only; change passwords in production):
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

## Production Deployment (MongoDB Atlas + Render + Vercel)

1. **MongoDB Atlas:** Create a cluster and dedicated database (`pulseworks_ai`), create a database user, restrict network IP access appropriately, and copy the SRV connection string.
2. **Backend (Render):**
   - Connect your GitHub repository using `render.yaml` (`rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/v1/health`).
   - Set environment variables on Render:
     - `NODE_ENV=production`
     - `MONGO_URI=<atlas-connection-string>`
     - `JWT_SECRET=<strong-random-64-char-hex-secret>`
     - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
     - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
     - `GEMINI_API_KEY`
     - `SYSTEM_BANNER=PulseWorks AI | production`
3. **Frontend (Vercel):**
   - Import the repository with Root Directory set to `frontend` (`frontend/vercel.json` handles SPA rewrites).
   - Set environment variables on Vercel:
     - `VITE_API_URL=https://<your-render-service>.onrender.com/api/v1`
     - `VITE_SOCKET_URL=https://<your-render-service>.onrender.com`
4. **Post-Deploy Verification:** Confirm `/api/v1/health` returns `200`, verify login sets `HttpOnly; Secure; SameSite=None` cookie over HTTPS, verify Socket.IO connects, and test Cloudinary upload + Gemini summary in production.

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
