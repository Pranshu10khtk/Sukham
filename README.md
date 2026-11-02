# Sukham (सुखम्) — Mindful MERN Task Manager

**Sukham** (*सुखम्* — peace, ease, well-being) is a calm, mindful productivity application built with the **MERN** stack (MongoDB, Express, React, Node.js) and Vite. Designed with serene aesthetics and student-friendly architecture, Sukham helps users organize daily intentions without overwhelming clutter.

---

## 🌿 Key Features

- **Mindful Visual Aesthetics**: Built around a calming color palette featuring warm cream (`#F8F7F0`), forest green (`#315C45`), sage accents (`#E8EEE3`), and off-white cards (`#FFFEFA`).
- **Interactive Multi-View Navigation**:
  - **My Day Focus**: Concentrates on today's active tasks and high-priority intentions.
  - **Upcoming**: Previews future deadlines.
  - **All Tasks**: Complete task repository.
  - **Completed**: Celebrates accomplished milestones.
- **Dynamic Prioritization ("What's Next")**:
  - Automatically identifies what needs your focus first:
    1. Overdue, unfinished tasks
    2. Tasks due today
    3. High-priority unfinished tasks
    4. Other upcoming unfinished tasks
- **Live Statistics**: Summary metrics (Total, Pending, Completed, High Priority) and completion percentage calculated dynamically from real data.
- **Full CRUD Capabilities**:
  - Create tasks with title, description, due date, priority, and category.
  - Inline completion toggle with timestamp tracking (`completedAt`).
  - Full modal task editor with escape key listener and accessible controls.
  - Safe task deletion with confirmation step to prevent accidental loss.
- **Search, Filters & Sorting**:
  - Real-time text search across titles and descriptions.
  - Filter by category (*Personal*, *Study*, *Work*, *Health*, *Other*).
  - Filter by priority (*Low*, *Medium*, *High*).
  - Filter by status (*Pending*, *In-Progress*, *Completed*).
  - Sort by date created, due date, priority, or title.
- **Responsive & Accessible**:
  - Fully tested on mobile (375px), tablet (768px/1024px), and desktop (1440px).
  - Collapsible mobile navigation drawer with touch targets and keyboard accessibility.

---

## 🛠️ Technology Stack

| Layer | Technologies & Packages |
|---|---|
| **Frontend** | React 19, Vite 8, Lucide React, Vanilla CSS Design System |
| **Backend** | Node.js (v24/v18+), Express 4, CORS, dotenv |
| **Database** | MongoDB, Mongoose 8 (Schema validation & indexing) |
| **Testing** | Node.js Native Test Runner (`node --test`), Supertest |

---

## 📁 Project Structure

```text
Sukham/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/              # Icons and static brand assets
│   │   ├── components/          # Modular React presentation components
│   │   │   ├── EmptyState.jsx   # Friendly empty/filtered states
│   │   │   ├── Header.jsx       # Top brand bar, date badge & status pill
│   │   │   ├── Sidebar.jsx      # Navigation views and category filters
│   │   │   ├── SummaryCards.jsx # Live task statistics cards
│   │   │   ├── TaskEditModal.jsx# Accessible dialog for editing all fields
│   │   │   ├── TaskFilters.jsx  # Search, category, priority, and sort bar
│   │   │   ├── TaskForm.jsx     # Task creation with expandable details
│   │   │   ├── TaskItem.jsx     # Individual card with check, tags & actions
│   │   │   ├── TaskList.jsx     # Task collection with loading & retry states
│   │   │   └── WhatsNext.jsx    # Priority suggestion banner
│   │   ├── pages/
│   │   │   └── Dashboard.jsx    # Main dashboard view orchestrating state
│   │   ├── services/
│   │   │   ├── api.js           # General API health check service
│   │   │   └── taskService.js   # Reusable CRUD API service
│   │   ├── utils/
│   │   │   └── taskHelpers.js   # Date helpers, stats & prioritization logic
│   │   ├── App.jsx              # Application root
│   │   ├── index.css            # Sukham CSS design system and tokens
│   │   └── main.jsx             # React DOM entry point
│   ├── .env                     # Client environment variables (VITE_API_URL)
│   ├── .env.example             # Client environment template
│   ├── package.json             # Frontend dependencies & build scripts
│   └── vite.config.js           # Vite dev server configuration & /api proxy
│
├── server/
│   ├── config/
│   │   └── db.js                # Mongoose connection & connection state helper
│   ├── controllers/
│   │   └── taskController.js    # Task CRUD business logic & validation
│   ├── middleware/
│   │   └── errorHandler.js      # 404 handler and safe error responses
│   ├── models/
│   │   └── Task.js              # Mongoose task schema & indexes
│   ├── routes/
│   │   ├── healthRoutes.js      # GET /api/health endpoint
│   │   └── taskRoutes.js        # /api/tasks REST endpoints
│   ├── tests/
│   │   └── task.test.js         # Automated backend integration test suite
│   ├── .env                     # Backend environment variables
│   ├── .env.example             # Backend environment template
│   ├── app.js                   # Express app configuration & middleware
│   ├── package.json             # Backend dependencies & npm scripts
│   └── server.js                # Server entry point & DB startup lifecycle
│
├── .gitignore                   # Root git ignore rules
└── README.md                    # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v18.0.0 or later (v24.x recommended)
- **npm**: v9.0.0 or later
- **MongoDB**: A running local MongoDB daemon (`mongodb://127.0.0.1:27017`) or a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) URI.

---

### Step 1: Install Dependencies

Open a terminal at the project root and install packages for both client and server:

```bash
# 1. Install backend packages
cd server
npm install

# 2. Install frontend packages
cd ../client
npm install
```

---

### Step 2: Start Development Servers

Run the backend and frontend in separate terminal windows:

#### Terminal 1 — Backend API Server
```bash
cd server
npm run dev
```
> The API server will connect to MongoDB and start on **`http://localhost:5000`**.

#### Terminal 2 — Frontend Client
```bash
cd client
npm run dev
```
> Vite will start the frontend on **`http://localhost:5173`**.

---

## 📡 REST API Documentation

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Success Code |
|---|---|---|---|
| `GET` | `/health` | Server and database status check | `200 OK` |
| `GET` | `/tasks` | Get all tasks (supports query filters) | `200 OK` |
| `POST` | `/tasks` | Create a new task | `201 Created` |
| `GET` | `/tasks/:id` | Get a specific task by ID | `200 OK` |
| `PUT` | `/tasks/:id` | Update task fields (`title`, `description`, etc.) | `200 OK` |
| `PATCH` | `/tasks/:id/complete` | Toggle task completion (`{ completed: true/false }`) | `200 OK` |
| `DELETE` | `/tasks/:id` | Delete a task by ID | `200 OK` |

### Query Parameters for `GET /api/tasks`

- `status`: Filter by status (`pending`, `in-progress`, `completed`).
- `priority`: Filter by priority (`low`, `medium`, `high`).
- `category`: Filter by category (`Personal`, `Study`, `Work`, `Health`, `Other`).
- `search`: Case-insensitive regex match on task `title` and `description`.
- `sortBy`: Sort field (`createdAt`, `dueDate`, `priority`, `title`).
- `sortOrder`: `asc` or `desc` (default: `desc`).

---

## 🧪 Running Automated Tests

Sukham includes an automated integration test suite written with Node's native test runner (`node:test`) and Supertest. It verifies health endpoints, task creation, validation rejections, single task retrieval, status toggling, field updates, and deletion against MongoDB.

Run the test suite from the `server` directory:

```bash
cd server
npm test
```

Expected output:
```text
✔ Sukham Backend API Automated Tests (16 passed, 0 failed)
```

To verify the frontend production build:

```bash
cd client
npm run build
```

---

## ⚠️ Current Scope & Limitations

- **Local Development Scope**: The current API endpoints are intended for single-workspace local development and pair-programming study.
- **No User Isolation**: Tasks are currently stored in a shared collection without per-user separation.
- **No Authentication**: User registration and login have intentionally not been implemented yet to keep initial data structures clean and student-friendly.

---

## 🗺️ Recommended Next Steps

1. **User Registration & Login**:
   - Implement `User` model with password hashing via `bcryptjs`.
   - Issue JWT tokens on successful login and return them to the client.
2. **Protected API Routes**:
   - Add authentication middleware (`authMiddleware.js`) to verify incoming JWT bearer tokens.
3. **Per-User Task Ownership**:
   - Associate each task with a `user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }` field.
   - Scope all CRUD operations (`find`, `create`, `findByIdAndUpdate`, `delete`) to the authenticated user's ID.
