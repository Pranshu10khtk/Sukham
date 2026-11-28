# Sukham (सुखम्) — Mindful Task Manager with Go TOTP Two-Factor Authentication

**Sukham** (*सुखम्* — peace, ease, well-being) is a calm, mindful productivity application built with the **MERN** stack (MongoDB, Express, React, Node.js) paired with a high-performance **Go microservice** for authenticator-based Two-Factor Authentication (TOTP 2FA).

Designed with serene aesthetics and enterprise-grade security, Sukham helps users organize daily intentions with peace of mind.

---

## 🌿 Key Features

- **Mindful Visual Aesthetics**: Built around a calming color palette featuring warm cream (`#F8F7F0`), forest green (`#315C45`), sage accents (`#E8EEE3`), and off-white cards (`#FFFEFA`).
- **Two-Factor Authentication (2FA)**:
  - Powered by a dedicated **Go microservice** using `github.com/pquerna/otp`.
  - Standard RFC 6238 TOTP (6 digits, 30-second window, SHA-1).
  - Compatible with Google Authenticator, Microsoft Authenticator, 1Password, Bitwarden, Authy, and Apple Passwords.
  - Generates instant QR code scan data URIs with manual alphanumeric setup keys.
  - Generates 8 single-use backup recovery codes (`XXXX-XXXX`) hashed with HMAC-SHA256.
  - Zero plaintext storage: TOTP secrets are encrypted at rest with **AES-256-GCM**.
  - Temporary challenge token guards login without establishing sessions prematurely.
- **Account Security & Session Management**:
  - Secure Change Password with validation and old password verification.
  - Permanent account deletion with complete task and session cleanup.
  - Active session indicator and clean logout.
  - Edit profile name directly from settings.
- **Dynamic Prioritization ("What's Next")**:
  - Automatically identifies what needs your focus first:
    1. Overdue, unfinished tasks
    2. Tasks due today
    3. High-priority unfinished tasks
    4. Other upcoming unfinished tasks
- **Categories & Priority Management**:
  - Pre-curated categories: *Personal*, *Study*, *Work*, *Health*, and custom categories.
  - Priority levels: *High*, *Medium*, *Low*.
- **Interactive Multi-View Navigation**:
  - *My Day Focus*, *Upcoming*, *All Tasks*, *Completed*, and category pages.
  - Live statistics and dynamic time-based mindful greetings.
  - Real-time search, filtering, and sorting.

---

## 🏗️ Architecture Overview

```text
┌─────────────────┐       HTTP (REST)       ┌─────────────────┐
│                 │ ──────────────────────> │                 │
│  React Frontend │                         │ Express Backend │
│   (Port 5173)   │ <────────────────────── │   (Port 5000)   │
│                 │                         │                 │
└─────────────────┘                         └────────┬────────┘
                                                     │
                                       Private HTTP  │  X-Service-Token
                                                     ▼
┌─────────────────┐                         ┌─────────────────┐
│     MongoDB     │ <────────────────────── │ Go OTP Service  │
│   (Port 27017)  │    (AES-256-GCM /       │   (Port 8081)   │
│                 │     HMAC-SHA256)        │ (pquerna/otp)   │
└─────────────────┘                         └─────────────────┘
```

> **Security Rule**: The React frontend **never** communicates directly with the Go OTP service or MongoDB. Express acts as the single secure gateway, authenticating with Go via an internal service token and encrypting all secrets before writing to the database.

---

## 🛠️ Technology Stack

| Layer | Technologies & Libraries |
|---|---|
| **Frontend** | React 19, Vite 8, Lucide React, Custom CSS Design System |
| **Backend** | Node.js (v18+/v24+), Express 4, Passport.js, express-session, bcryptjs |
| **OTP Service** | Go 1.22+, `github.com/pquerna/otp`, `image/png` QR encoder |
| **Database** | MongoDB, Mongoose 8 (AES-256-GCM encryption, HMAC-SHA256 recovery hashing) |
| **Testing** | Node.js Native Test Runner (`node:test`), Go standard testing (`testing`) |

---

## 📁 Project Structure

```text
Sukham/
├── client/                      # React frontend
│   ├── src/
│   │   ├── components/          # UI components (Header, Sidebar, SummaryCards, etc.)
│   │   ├── context/             # AuthContext (login, 2FA challenge, signup, session)
│   │   ├── pages/               # Dashboard, Login, Signup, Settings, Categories, etc.
│   │   ├── services/            # authService.js, taskService.js
│   │   ├── utils/               # taskHelpers.js (prioritization, greetings, dates)
│   │   ├── index.css            # Sukham design system and tokens
│   │   └── main.jsx             # Entry point
│   └── package.json
│
├── server/                      # Express backend API
│   ├── config/                  # MongoDB and Passport configuration
│   ├── controllers/             # authController, taskController, twoFactorController
│   ├── middleware/              # authMiddleware, errorHandler
│   ├── models/                  # User.js (encrypted TOTP fields), Task.js
│   ├── routes/                  # authRoutes, taskRoutes, twoFactorRoutes, healthRoutes
│   ├── services/                # otpService.js (Go HTTP client)
│   ├── utils/                   # cryptoUtils.js (AES-256-GCM), recoveryCodes.js
│   ├── tests/                   # Automated Node test runner suites
│   └── package.json
│
├── otp-service/                 # Go TOTP microservice
│   ├── main.go                  # /health, /setup, /verify handlers
│   ├── main_test.go             # Automated Go tests
│   └── go.mod                   # github.com/pquerna/otp dependency
│
├── package.json                 # Root convenience scripts
└── README.md                    # Project documentation
```

---

## ⚙️ Environment Variables

### Backend (`server/.env`)

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/sukham
CLIENT_URL=http://localhost:5173
SESSION_SECRET=your-strong-random-session-secret-here

# Go OTP Service Integration
OTP_SERVICE_URL=http://localhost:8081
OTP_SERVICE_TOKEN=sukham-internal-service-token-secret-change-me

# AES-256-GCM Encryption Key (64 hex characters or 32-byte secret)
TOTP_ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
```

### Go OTP Service (`otp-service/.env` or system environment)

```env
PORT=8081
OTP_SERVICE_TOKEN=sukham-internal-service-token-secret-change-me
```

### Frontend (`client/.env`)

```env
VITE_API_URL=http://localhost:5000
```

---

## 🚀 Running the Application

### 1. Start the Go OTP Service

In your first terminal:

```bash
cd otp-service
go run .
```

Output:
```text
[Go OTP Service] Starting Sukham TOTP Service on port 8081...
[Go OTP Service] Ready for setup and verification requests.
```

### 2. Start the Express Backend

In your second terminal:

```bash
cd server
npm install
npm run dev
```

Output:
```text
MongoDB connected: 127.0.0.1
Server running on port 5000
```

### 3. Start the React Frontend

In your third terminal:

```bash
cd client
npm install
npm run dev
```

Output:
```text
VITE v8.3.5 ready in 250 ms
➜ Local: http://localhost:5173/
```

Open **`http://localhost:5173`** in your browser.

---

## 📡 API Reference

### Two-Factor Authentication (`/api/security/totp` or `/api/auth/2fa`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/status` | Private | Returns whether 2FA is active and remaining recovery codes count. |
| `POST` | `/setup` | Private | Requests Go service to generate a secret & QR code; stores encrypted pending secret. |
| `POST` | `/verify-setup` | Private | Verifies initial 6-digit OTP from authenticator; activates 2FA and returns 8 recovery codes. |
| `POST` | `/cancel-setup` | Private | Discards unverified pending setup secret. |
| `POST` | `/verify-login` | Public (Token) | Validates 6-digit OTP or backup recovery code during login challenge; finalizes session. |
| `POST` | `/disable` | Private | Disables 2FA (requires current password and valid OTP/recovery code). |
| `POST` | `/regenerate-recovery` | Private | Generates a fresh set of 8 recovery codes (requires current password and OTP). |

### Authentication & Account (`/api/auth`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/signup` | Public | Register a new account. |
| `POST` | `/login` | Public | Authenticates credentials; returns `{ requiresTwoFactor: true, tempToken }` if 2FA is enabled, or directly establishes session. |
| `GET` | `/me` | Private | Returns safe profile of authenticated user. |
| `POST` | `/logout` | Private | Destroys current session and clears cookies. |
| `PUT` | `/profile` | Private | Update user display name and username. |
| `PUT` | `/change-password` | Private | Change password with old password verification. |
| `DELETE` | `/delete-account` | Private | Permanently delete user, all tasks, and destroy session. |

### Go OTP Microservice Endpoints (Internal Port 8081)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Service health check (`status`, `service`, `version`). |
| `POST` | `/setup` | Token | Generates TOTP key and Base64 QR code PNG data URI. |
| `POST` | `/verify` | Token | Validates submitted TOTP code against secret. |

---

## 🧪 Comprehensive Testing System (One-Terminal Runner)

Sukham features a unified multi-layer testing system executable from **a single terminal** at the repository root via PowerShell or npm scripts.

The automated test runner ([`test-all.ps1`](file:///c:/Users/sonsp/OneDrive/Desktop/general_project/Sukham/test-all.ps1)) orchestrates the lifecycle of required services (Go OTP microservice on port 8081, Express API on port 5000, and Vite client on port 5173), polls health endpoints until ready, runs tests in a structured sequence, cleans up child processes, and generates a formatted Markdown report ([`test-report.md`](file:///c:/Users/sonsp/OneDrive/Desktop/general_project\Sukham\test-report.md)).

### Quick Start: Run Everything from One Terminal

From the root directory:

```powershell
# Run the complete test suite across all 7 testing types
npm run test:all
```
*(or run directly in PowerShell: `.\test-all.ps1`)*

### Individual Test Commands

| Testing Type | Command | Frameworks & Tools | Scope |
|---|---|---|---|
| **All Tests** | `npm run test:all` | PowerShell Orchestrator | Complete sequential execution of all 7 test categories with report. |
| **Unit Testing** | `npm run test:unit` | Vitest + Go standard `testing` | Frontend helpers, time-based greetings, stats math, and Go OTP key generation. |
| **Component Testing** | `npm run test:component` | React Testing Library + Vitest | Isolated component rendering, mindful UI states, SummaryCards, and WhatsNext interactions. |
| **Backend Integration** | `npm run test:integration` | Jest + Supertest | Express routes, validation schemas, session guards, and error responses. |
| **End-to-End (E2E)** | `npm run test:e2e` | Playwright (Headless Chromium) | Full user flow: registration, dashboard greeting, task creation, inline completion, and logout/login. |
| **Performance Testing** | `npm run test:performance` | k6 / Node Concurrent Benchmark | Multi-concurrency throughput and p50/p95/p99 latency analysis against API endpoints. |
| **Regression Testing** | `npm run test:regression` | Node.js Native Test Runner | Comprehensive baseline suite ensuring zero regressions across all core features. |
| **Security Testing** | `npm run test:security` | Node Test Runner + npm audit | Session tampering, credential leakage prevention, AES-256-GCM integrity, single-use recovery codes, and dependency audits. |

### Generated Test Report

Upon test completion, a Markdown report is saved at [`test-report.md`](file:///c:/Users/sonsp/OneDrive/Desktop/general_project/Sukham/test-report.md) with individual status badges (`[PASS]` / `[FAIL]`), execution durations, and framework breakdowns.


---

## 🔔 Web Push Notification & Progressive Web App (PWA) System

Sukham incorporates a production-grade Web Push Notification System and PWA infrastructure allowing users to install the application and receive real-time task alerts even when the browser or app is closed across Android, iOS (Safari 16.4+), Windows, macOS, and Linux.

### Architecture Overview

```mermaid
flowchart TD
    Client["React + Vite Client\n(Service Worker: sw.js)"]
    PushAPI["Browser Push Service\n(FCM / Mozilla Autopush / Apple WebPush)"]
    Express["Express Backend\n(/api/notifications)"]
    Scheduler["Automated Scheduler\n(node-cron worker)"]
    Mongo[("MongoDB Atlas\nPushSubscription & Notification")]

    Client -- "1. Registers sw.js & requests permission" --> Client
    Client -- "2. Subscribes with VAPID Public Key" --> PushAPI
    PushAPI -- "3. Returns PushSubscription" --> Client
    Client -- "4. POST /api/notifications/subscribe" --> Express
    Express -- "5. Upserts multi-device record" --> Mongo

    Scheduler -- "6. Polls due reminders (reminderAt <= now)" --> Mongo
    Scheduler -- "7. Atomically locks task (reminderSent: true)" --> Mongo
    Scheduler -- "8. web-push.sendNotification()" --> PushAPI
    PushAPI -- "9. Wakes Service Worker push event" --> Client
```

### Key Capabilities

1. **Progressive Web App (PWA)**:
   - Web App Manifest ([`manifest.json`](file:///c:/Users/sonsp/OneDrive/Desktop/general_project/Sukham/client/public/manifest.json)) with standalone display, theme color (`#315C45`), and background (`#F8F7F0`).
   - Dedicated 192x192 and 512x512 app icons.
   - Install prompt banner in Settings and iOS Safari "Add to Home Screen" instructions.
   - Service worker ([`sw.js`](file:///c:/Users/sonsp/OneDrive/Desktop/general_project/Sukham/client/public/sw.js)) handling background push events and navigation clicks.

2. **VAPID Web Push Protocol**:
   - Backend `web-push` library with VAPID key pair authentication.
   - Public key securely exposed via `GET /api/notifications/vapid-public-key`.
   - Private key kept exclusively server-side and never exposed to the frontend.

3. **Multi-Device Push Subscription Management**:
   - Model: [`PushSubscription.js`](file:///c:/Users/sonsp/OneDrive/Desktop/general_project/Sukham/server/models/PushSubscription.js) storing unique endpoint, `keys` (`p256dh`, `auth`), user agent, and device label.
   - Automatic cleanup of expired or unsubscribed endpoints (HTTP 404/410).

4. **Task Reminders & Scheduled Background Cron**:
   - Tasks support optional `reminderAt` datetime picker in both quick creation and detailed edit modals.
   - Background scheduler ([`reminderScheduler.js`](file:///c:/Users/sonsp/OneDrive/Desktop/general_project/Sukham/server/services/reminderScheduler.js)) runs once per minute using `node-cron`.
   - **Atomic Idempotency**: Uses `findOneAndUpdate({ _id, reminderSent: false })` to ensure reminders are never duplicated.
   - Completed or deleted tasks are never reminded.
   - User-defined **Quiet Hours** mute audible notifications during rest periods while logging notifications to in-app history.

5. **In-App Notification Center**:
   - Notification Bell in Header with live unread badge counter.
   - Dropdown panel with mindful empty state, relative timestamps, single & bulk read actions, and task jump links.

### VAPID Keys Setup

To regenerate or configure VAPID keys:

```bash
# Generate keys via npx
npx web-push generate-vapid-keys
```

Add the generated values to `server/.env`:

```env
VAPID_PUBLIC_KEY=your_generated_public_key
VAPID_PRIVATE_KEY=your_generated_private_key
VAPID_SUBJECT=mailto:support@sukham.local
```

---

## 🔒 Security Best Practices Implemented

1. **Defense in Depth**: Secrets are encrypted at rest with AES-256-GCM. If the database is compromised, the attacker cannot generate valid OTPs without the server-side environment key.
2. **Timing Attack Protection**: Password comparison uses `bcrypt.compare`; recovery codes are hashed and checked against sanitized inputs.
3. **Single-Use Recovery Codes**: Each recovery code can only be used once. Used codes are stamped with `used: true` and `usedAt`.
4. **No Premature Sessions**: Users with 2FA enabled do NOT receive an active authenticated session upon password verification. Only after the 2FA challenge is verified is the session created.
5. **Private Microservice**: The Go service is not exposed to the public internet and validates the `X-Service-Token` header.
6. **Mongoose `select: false`**: Sensitive fields (`password`, `totpSecretEncrypted`, `totpPendingSecretEncrypted`, `recoveryCodes`) are excluded from queries by default and sanitized in `toSafeObject()`.
