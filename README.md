# StudyFlow 📊 Academic Study Tracker & Planner

**StudyFlow** is a complete, full-stack, Notion-inspired study tracker designed with pixel-perfect layouts, responsive interfaces, and glassmorphic micro-animations. It offers structured workflows for setting goals, logging Pomodoro sessions, tracking analytics, compiling study notes, and attaching learning resource assets.

---

## 🛠️ Technological Architecture

*   **Frontend**: React 19 + Vite + Tailwind CSS + React Router v6 + Axios + Lucide React + Recharts Metrics + Motion (Framer Motion)
*   **Backend**: Node.js + Express.js + Mongoose/MongoDB (with full local file-based JSON DB fallback for preview environment validation) + JWT + Multer PDF File Storage + bcryptjs secure hashing

---

## 📁 Organized Layout Structure

```text
studyflow/
├── backend/
│   ├── config/db.ts         # Dual DB selector (MongoDB with local file-based JSON fallback)
│   ├── middleware/auth.ts   # Security validation middleware checking Bearer tokens
│   ├── models/              # Schema collection definitions
│   │   ├── User.ts
│   │   ├── Subject.ts
│   │   ├── StudySession.ts
│   │   └── Note.ts
│   └── routes/              # RESTful API routing controllers
│       ├── auth.ts
│       ├── subjects.ts
│       ├── sessions.ts
│       └── notes.ts
├── src/                     # React Frontend Structure
│   ├── components/          # Reusable shared templates (Sidebar, Header, Layout)
│   ├── context/             # Core Context Engine (AuthContext, ThemeContext, Built-in Toasts)
│   ├── pages/               # Multi-dimensional Views (Dashboard, Notes, Sessions, etc.)
│   ├── api.ts               # central Axios configuration with Interceptors
│   ├── main.tsx             # Entry point
│   └── App.tsx              # Router junction protected guards
├── index.html               # Entry frame
├── server.ts                # Fullstack unified start script managing Express & Vite bundler
├── package.json             # Main commands, scripts, dependencies
├── tsconfig.json            # Strict type configs
└── vite.config.ts           # Bundler options
```

---

## ⚙️ Environment Configuration

Define these variables within your local `.env` configuration file inside your project root to run the system:

```env
# Server Port (Defaults to 3000 in AI Studio workspace)
PORT=3000

# Secret phrase used to sign JWT Tokens
JWT_SECRET="studyflow_super_secret_signing_key_987654"

# MongoDB connection string (e.g., MongoDB Atlas or local daemon)
# Note: If left blank or unspecified, StudyFlow automatically falls back to an embedded
# high-performance JSON-based database (`/backend/data/db.json`) ensuring complete interactive operations
# right out-of-the-box in sandbox/demo previews!
MONGO_URI=""
```

---

## 🚦 Installation & Step-by-Step Launch

### 1. Retrieve Packages & Dependencies
Pull down all base modules and dev libraries registered inside `package.json`:
```bash
npm install
```

### 2. Launch Development Servers
Run the full-stack server under development mode. This boots up the consolidated Express server on port 3000, hooking up database controllers and streaming the Vite React client:
```bash
npm run dev
```

### 3. Compile Production Bundle
Bundle up the client bundle with optimized static chunks and package the Node Express server:
```bash
npm run build
```

### 4. Boot Standalone Production Server
Launch compiled bundles at `dist/` directly onto runtime engines:
```bash
npm start
```

---

## 🎨 Premium Visual Highlights & Usability Features

1.  **Dual-Persistence Ready**: Securely connects to MongoDB Atlas or local instances. If no server URI is detected inside `.env`, it smoothly activates its own embedded JSON-file fallback, enabling 100% interactive testing inside preview boxes safely (entries can be deleted, tasks logged, notes added, charts drawn in real-time).
2.  **Built-in Toast Alert Center**: Completely custom, slide-in glassmorphic alerts powered by `motion` that prompt users whenever actions complete, avoiding heavy outside packages.
3.  **Pomodoro Companion**: Switch between 25-minute focus intervals, 5-minute short breaks, or 15-minute long breaks. Completion triggers automatic hour metrics growth directly onto active course boards, accompanied by a synthesised Web Audio completion chime.
4.  **3-in-1 Notebook**: Takes standard textual lecture notes, maps customized website references, and accepts PDF document uploads (slides). Clicking "View PDF" loads documents within an inline glassmorphic lightbox frame.
