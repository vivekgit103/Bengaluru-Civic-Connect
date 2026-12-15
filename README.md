# Bengaluru Civic Connect

**Bengaluru Civic Connect** is a full-stack MERN (MongoDB, Express.js, React, Node.js) smart civic grievance reporting and SLA tracking platform designed for Bengaluru citizens, department officials, and city administrators.

## Live Deployment

| Service | URL |
|---|---|
| Frontend | https://bengaluru-civic-connect-web.onrender.com |
| Backend API | https://bengaluru-civic-connect-api.onrender.com |
| Health Check | https://bengaluru-civic-connect-api.onrender.com/api/health |

Deployment instructions are in [`DEPLOYMENT.md`](DEPLOYMENT.md).

---

## Key Features

### Core Capabilities
- **Role-Based Authentication & Security**: JWT authentication, `bcryptjs` password hashing, rate-limited auth routes, Helmet security headers, CORS protection, Express-Validator request validation, and role-based route guards (`citizen`, `official`, `admin`).
- **Citizen Google Sign-In & Password Reset**: Citizens can sign up or sign in with **Continue with Google** (Google Identity Services) alongside email/password. Every password field has a show/hide eye toggle. A **Forgot password?** flow emails a 6-digit reset code (10-minute expiry, hashed at rest, attempt-limited) that the citizen enters in the app to set a new password.
- **Geo-Tagged Complaint Submission**: Citizens report issues (`Pothole`, `Garbage`, `Water Leakage`, `Streetlight`, `Drainage`, `Other`) with photo upload (Cloudinary when configured, automatic local `/uploads` fallback) and interactive Leaflet map pin / GPS geolocation.
- **Filtering, Search & Pagination**: Filter complaints by category, status, Bengaluru area, date range, overdue flag, and keyword search.
- **Status Tracking & Timeline**: Every status transition (`Pending` → `In Progress` → `Resolved`) and SLA escalation is recorded in an auditable timeline with remarks and actor details.
- **Citizen Feedback**: One-time 1–5 star rating and comment allowed only after complaint resolution by the reporting citizen.
- **Dark / Light Mode**: Persistent theme toggle in the navbar (stored in `localStorage`, follows OS preference by default) with dark styling for cards, forms, charts, and Leaflet maps.

### Smart Civic Features
1. **Department Auto-Routing**:
   - `Pothole` → **Roads & Infrastructure**
   - `Garbage` → **Solid Waste Management**
   - `Water Leakage` → **Water Supply (BWSSB)**
   - `Streetlight` → **Electricity (BESCOM)**
   - `Drainage` → **Storm Water Drain**
   - `Other` → **General/Admin**
2. **Interactive Live City Map**: Leaflet + OpenStreetMap view with color-coded status pins (`Pending`, `In Progress`, `Resolved`, `Overdue`), popups linking to complaint details, and category/status/area filters.
3. **50m Geospatial Duplicate Detection**: Uses MongoDB `2dsphere` `$near` queries on submission to warn about unresolved same-category complaints within 50 meters—allowing citizens to **Support** (upvote) the existing complaint or choose **Submit Anyway**.
4. **SLA Countdown & Automated Escalation**: Category-based SLAs (Garbage 24h, Water Leakage & Drainage 48h, Pothole & Streetlight & Other 72h). A `node-cron` job runs every 15 minutes to flag overdue complaints and notify Admins.
5. **In-App & Optional Email Notifications**: Bell icon dropdown with unread count, mark-as-read, and alerts on submission, assignment, status updates, SLA escalation, and resolution. Optional Nodemailer email dispatch controlled by `ENABLE_EMAIL_NOTIFICATIONS`.
6. **Admin Analytics & Density Heatmap**: Recharts visualizations (by category, by status, 30-day trend), `leaflet.heat` complaint density heatmap with Pins/Heatmap toggle, assignment/reassignment controls, overdue tracker, and user management.

---

## Folder Structure

```text
city-challenges/
├── backend/
│   ├── config/          # DB, Cloudinary, constants & SLA/department mappings
│   ├── controllers/     # Auth, Complaint, User, Admin, Notification controllers
│   ├── jobs/            # 15-minute SLA escalation node-cron job
│   ├── middleware/      # JWT auth, Multer upload, validation, rate limiter, errors
│   ├── models/          # Mongoose schemas (User, Complaint w/ 2dsphere, Notification)
│   ├── routes/          # Express route definitions
│   ├── seed/            # Database seed script (accounts; optional 25-complaint sample set)
│   ├── tests/           # Integration test suite (node:test + supertest)
│   ├── uploads/         # Local fallback storage for uploaded complaint images
│   ├── utils/           # Department router, SLA calculator, email & notification helpers
│   ├── app.js           # Express app configuration
│   ├── server.js        # Server entrypoint
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/         # Axios instance w/ JWT interceptor + typed endpoint wrappers
│   │   ├── components/  # Navbar, Maps, HeatmapLayer, Timeline, Badges, Modals
│   │   ├── context/     # AuthContext, NotificationContext & ThemeContext
│   │   ├── pages/       # Landing, Auth, Citizen/Official/Admin Dashboards, Map, Details
│   │   ├── utils/       # Constants & date/SLA formatters
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── docs/
│   └── screenshots/     # README walkthrough screenshots
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API health check |
| `POST` | `/api/auth/register` | Public | Register a new citizen account |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/auth/google/config` | Public | Check whether Google Sign-In (or local demo mode) is available |
| `POST` | `/api/auth/google` | Public | Verify a Google ID token and sign up / sign in a citizen |
| `POST` | `/api/auth/google/demo` | Public (non-production, unconfigured only) | Local simulated Google sign-in for demos and tests |
| `POST` | `/api/auth/forgot-password` | Public | Generate a 6-digit reset code and email it (rate-limited) |
| `POST` | `/api/auth/reset-password` | Public | Verify the emailed code and set a new password (rate-limited) |
| `GET` | `/api/auth/me` | Private | Fetch authenticated user profile |
| `PUT` | `/api/auth/me` | Private | Update user name/phone |
| `GET` | `/api/complaints` | Private | List complaints (scoped by role, filtered & paginated) |
| `GET` | `/api/complaints/map` | Private | Fetch complaint coordinates & status for Map View |
| `POST` | `/api/complaints/check-duplicate` | Private | Check 50m radius for unresolved duplicate complaints |
| `POST` | `/api/complaints` | Private | Create complaint (multipart photo, auto-routing, duplicate check) |
| `GET` | `/api/complaints/:id` | Private | Get complaint details, timeline, and feedback |
| `PATCH` | `/api/complaints/:id/status` | Official / Admin | Update complaint status and add remark |
| `POST` | `/api/complaints/:id/support` | Private | Upvote/support an unresolved complaint |
| `POST` | `/api/complaints/:id/feedback` | Citizen (Creator) | Submit 1–5 star rating & comment after resolution |
| `GET` | `/api/admin/stats` | Admin | Dashboard stats, chart aggregations, and heatmap points |
| `GET` | `/api/admin/overdue` | Admin | List SLA-breached unresolved complaints |
| `PATCH` | `/api/admin/complaints/:id/assign` | Admin | Assign/reassign complaint to official or override department |
| `POST` | `/api/admin/sla-check` | Admin | Manually trigger SLA escalation job |
| `GET` | `/api/users` | Admin | List all users with role/search filters |
| `GET` | `/api/users/officials` | Official / Admin | List active department officials |
| `POST` | `/api/users` | Admin | Create a new user or department official |
| `PUT` | `/api/users/:id` | Admin | Update user role, department, or active status |
| `DELETE` | `/api/users/:id` | Admin | Delete a user account |
| `GET` | `/api/notifications` | Private | Get user notifications and unread count |
| `PATCH` | `/api/notifications/:id/read` | Private | Mark a single notification as read |
| `PATCH` | `/api/notifications/read-all` | Private | Mark all notifications as read |

---

## Setup & Run Instructions

### Prerequisites
- **Node.js** v20.19+ (or v22.12+) and **npm**
- **MongoDB** (local MongoDB Community Server running on `mongodb://127.0.0.1:27017` or a MongoDB Atlas connection string). Not required for the Quick Demo, which starts an in-memory MongoDB automatically.

### Quick Demo (no MongoDB required)
The fastest way to try the full app is the in-memory demo server. It boots an embedded MongoDB, seeds the admin, officer, and citizen accounts with an **empty complaint board**, and exposes the same API on port 5000.

```bash
# Terminal 1 - API with seeded in-memory database
cd backend
npm install
npm run demo

# Terminal 2 - React client
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` and sign in with any account from the table below. Demo data resets every time the demo server restarts.

Want sample data for a walkthrough? Start the demo server with `SEED_SAMPLE_COMPLAINTS=true npm run demo` (PowerShell: `$env:SEED_SAMPLE_COMPLAINTS='true'; npm run demo`) to load 25 Bengaluru complaints.

### 1. Backend Setup (persistent MongoDB)
```bash
cd backend
npm install
cp .env.example .env
```
Edit `backend/.env` and set your `MONGO_URI` and a strong `JWT_SECRET`.

Seed the demo accounts with a clean, empty complaint board:
```bash
npm run seed
```

Optional: load 25 sample Bengaluru complaints for a populated demo:
```bash
npm run seed:sample
```

Start the backend API server:
```bash
npm run dev
```
The API runs on `http://localhost:5000`.

### 2. Frontend Setup
Open a new terminal:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173` in your browser. The frontend works with the default local API URL; the copied `.env` is only needed when the API or static server runs elsewhere.

### 3. Verify the Build & Tests
```bash
cd backend
npm test          # integration tests (node:test + supertest + in-memory MongoDB)

cd ../frontend
npm run build     # production bundle sanity check
```

### 4. Optional: Enable Google Sign-In & Real Reset Emails

**Continue with Google (citizen login/register)**
1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth 2.0 Client ID → Web application**.
2. Add `http://localhost:5173` (and your deployed frontend origin) to **Authorized JavaScript origins**.
3. Set `GOOGLE_CLIENT_ID=<your client id>` in `backend/.env` and restart the backend. No client secret is required; the frontend receives a Google ID token and the backend verifies it.
4. New Google emails automatically create a **citizen** account; an existing citizen email is linked to that Google account. Official and admin accounts must continue using email/password.

If `GOOGLE_CLIENT_ID` is empty in development/demo, the citizen login and register pages show a clearly labelled **Continue with Google (Demo)** button that opens an in-app account chooser. In production the demo endpoint is disabled, and when Google is unconfigured the Google button is hidden.

**Password reset email**
- Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` in `backend/.env` (for Gmail, use an App Password). Reset emails use these SMTP credentials whenever they are configured, even though `ENABLE_EMAIL_NOTIFICATIONS` only controls optional complaint notifications.
- In production (`NODE_ENV=production`), SMTP is required for **Forgot password?**.
- In local development/demo without SMTP, the backend returns the 6-digit code to the app (it is shown in a clearly marked development box on the reset screen and logged on the server) so the full flow can be tested without an email account. Codes expire after 10 minutes, are stored hashed, are single-use, allow 5 incorrect attempts, and reset routes are rate-limited.

---

## Demo Login Credentials (Created by `npm run seed` or `npm run demo`)

Password for all demo accounts: **`Password@123`**

| Role | Email | Department |
| :--- | :--- | :--- |
| **Admin** | `admin@bengalurucivic.in` | All Departments |
| **Official** | `roads@bengalurucivic.in` | Roads & Infrastructure |
| **Official** | `waste@bengalurucivic.in` | Solid Waste Management |
| **Official** | `water@bengalurucivic.in` | Water Supply (BWSSB) |
| **Official** | `power@bengalurucivic.in` | Electricity (BESCOM) |
| **Official** | `drain@bengalurucivic.in` | Storm Water Drain |
| **Official** | `general@bengalurucivic.in` | General/Admin |
| **Citizen** | `arjun@citizen.in` | — |
| **Citizen** | `meera@citizen.in` | — |

---

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/landing.jpeg" alt="Landing page with auto-routing overview" /><br /><sub><b>Landing page</b> — SLA cards and auto-routing overview</sub></td>
    <td width="50%"><img src="docs/screenshots/citizen-dashboard.jpeg" alt="Citizen dashboard with complaint cards and SLA badges" /><br /><sub><b>Citizen dashboard</b> — filters, SLA countdowns and status badges</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/report-issue.jpeg" alt="Complaint submission with Leaflet map picker" /><br /><sub><b>Report an issue</b> — Leaflet pin drop, GPS and photo upload</sub></td>
    <td width="50%"><img src="docs/screenshots/complaint-details.jpeg" alt="Complaint timeline and citizen feedback" /><br /><sub><b>Complaint details</b> — auditable timeline, routing, feedback and map</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/live-map.jpeg" alt="Bengaluru live map with color-coded pins" /><br /><sub><b>Live city map</b> — colour-coded pins for every open and resolved issue</sub></td>
    <td width="50%"><img src="docs/screenshots/official-dashboard.jpeg" alt="Department official complaint queue" /><br /><sub><b>Official queue</b> — department-scoped complaints and status updates</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/admin-dashboard.jpeg" alt="Admin analytics dashboard" /><br /><sub><b>Admin analytics</b> — KPI cards and Recharts visualisations</sub></td>
    <td width="50%"><img src="docs/screenshots/admin-heatmap.jpeg" alt="Leaflet density heatmap of complaints" /><br /><sub><b>Density heatmap</b> — citywide complaint hotspots</sub></td>
  </tr>
</table>

