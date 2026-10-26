# Sukham — MERN Stack Project Foundation

Sukham (*सुखम्* — peace, ease, well-being) is a mindful task manager application foundation built with MongoDB, Express.js, React (Vite), and Node.js.

This repository provides a clean, decoupled development environment and architectural skeleton. No task manager business logic or database models have been pre-built, allowing you to implement each feature step-by-step.

---

## 📁 Directory Structure

```text
Sukham/
├── .gitignore               # Root git ignore rules (node_modules, .env, dist)
├── README.md                # Project documentation & setup instructions
├── client/                  # Frontend application (React + Vite)
│   ├── public/              # Static public assets (favicon.svg)
│   ├── src/
│   │   ├── assets/          # Static assets (images, icons)
│   │   ├── components/      # Reusable React components (ApiStatusCard.jsx)
│   │   ├── context/         # React state context providers
│   │   ├── hooks/           # Custom React hooks
│   │   ├── layouts/         # Layout wrapper components
│   │   ├── pages/           # Application views / pages
│   │   ├── services/        # API client and network services (api.js)
│   │   ├── utils/           # Frontend utilities and formatting helpers
│   │   ├── App.jsx          # Root welcome screen component
│   │   ├── index.css        # Design system, CSS reset & theme variables
│   │   └── main.jsx         # React application entry point
│   ├── .env.example         # Client environment documentation
│   ├── index.html           # HTML5 document template
│   ├── package.json         # Frontend dependencies and npm scripts
│   └── vite.config.js       # Vite build configuration with /api proxy
└── server/                  # Backend API (Node.js + Express)
    ├── config/
    │   └── db.js            # Mongoose MongoDB connection & status helper
    ├── controllers/         # Request handling & business logic controllers
    ├── middleware/          # Express middleware (errorHandler.js)
    ├── models/              # Mongoose data models & schemas
    ├── routes/              # Express API route modules (healthRoutes.js)
    ├── utils/               # Server-side utility functions
    ├── .env                 # Local environment variables (git-ignored)
    ├── .env.example         # Template for environment variables
    ├── app.js               # Express application initialization & middleware
    ├── package.json         # Backend dependencies and npm scripts
    └── server.js            # Server entry point & HTTP listener
```

---

## 🛠️ Tech Stack & Installed Packages

### Frontend (`client/`)
- **React (v19)**: Modern declarative UI library.
- **Vite (v8)**: Fast build tool and development server with hot module replacement (HMR).
- **@vitejs/plugin-react**: Official React plugin for Vite.

### Backend (`server/`)
- **Express (v4)**: Minimalist, flexible web framework for Node.js REST APIs.
- **Mongoose (v8)**: Elegant MongoDB object modeling and schema validation.
- **dotenv (v16)**: Zero-dependency module that loads environment variables from `.env`.
- **cors (v2)**: Express middleware for Cross-Origin Resource Sharing.
- **nodemon (v3)** *(devDependencies)*: Development tool that automatically restarts the Node server upon file changes.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or later (v24.x recommended)
- **npm**: v9.0.0 or later
- **MongoDB**: A running local MongoDB daemon (`mongodb://127.0.0.1:27017`) or a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster.

---

### Step 1: Install Dependencies

Open a terminal at the project root (`Sukham/`) and install dependencies for both client and server:

```bash
# 1. Install backend dependencies
cd server
npm install

# 2. Install frontend dependencies
cd ../client
npm install
```

---

### Step 2: Configure Environment Variables

The backend uses a `server/.env` file. A default one has been prepared for local development:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/sukham
CLIENT_URL=http://localhost:5173
```

If you ever need to recreate it, copy from the template:
```bash
cp server/.env.example server/.env
```

---

### Step 3: Start Development Servers

Run the backend and frontend in **separate terminal windows**:

#### Terminal 1 — Backend Server
```bash
cd server
npm run dev
```
> The API server will start on [http://localhost:5000](http://localhost:5000) using `nodemon`.

#### Terminal 2 — Frontend Client
```bash
cd client
npm run dev
```
> Vite will start the frontend on [http://localhost:5173](http://localhost:5173).

---

## 🌐 Verifying Frontend-Backend Connectivity

1. Open your browser and navigate to **[http://localhost:5173](http://localhost:5173)**.
2. The welcome screen features a live **Backend & Database Connectivity** card.
3. This card calls `/api/health` via the Vite proxy (`vite.config.js` forwards `/api` to `http://localhost:5000`).
4. You can also test the backend directly:
   ```bash
   curl http://localhost:5000/api/health
   ```
   **Expected JSON response:**
   ```json
   {
     "status": "ok",
     "message": "Sukham API is running",
     "timestamp": "2026-10-27T04:43:14.000Z",
     "uptime": "4s",
     "database": {
       "status": "connected",
       "connected": true
     }
   }
   ```

---

## ☁️ Configuring MongoDB Atlas

To connect Sukham to a cloud-hosted MongoDB Atlas cluster instead of local MongoDB:

1. **Create an Atlas Account**: Visit [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and sign up for a free M0 cluster.
2. **Set up a Database User**:
   - Go to **Database Access** &rarr; **Add New Database User**.
   - Choose Password authentication, note your username and password.
3. **Allow Network Access**:
   - Go to **Network Access** &rarr; **Add IP Address**.
   - For development, add `0.0.0.0/0` (Allow access from anywhere) or your current IP.
4. **Get Connection String**:
   - Go to **Database** &rarr; click **Connect** on your cluster.
   - Choose **Drivers** (Node.js).
   - Copy the connection string format:
     ```text
     mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/sukham?retryWrites=true&w=majority
     ```
5. **Update `server/.env`**:
   Replace the `MONGODB_URI` line in `server/.env`:
   ```env
   MONGODB_URI=mongodb+srv://yourUser:yourPassword@cluster0.abcde.mongodb.net/sukham?retryWrites=true&w=majority
   ```
6. **Restart Backend**:
   Save `server/.env` and restart `npm run dev`. Sukham will connect to your Atlas cluster automatically.

---

## 📜 Available NPM Scripts

### Backend (`server/`)
- `npm run dev`: Starts the server with `nodemon` for auto-restart on changes.
- `npm start`: Starts the server with standard `node server.js` for production.

### Frontend (`client/`)
- `npm run dev`: Starts Vite local dev server with HMR at `http://localhost:5173`.
- `npm run build`: Bundles optimized production assets into `client/dist/`.
- `npm run preview`: Previews the production build locally.
