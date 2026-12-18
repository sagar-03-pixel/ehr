# Aetheria EHR — AI-Powered Electronic Health Record Platform

A full-stack, production-ready **AI-Powered Electronic Health Record (EHR) System** combining a modern **React 18 + TypeScript + Tailwind CSS** SPA frontend with a **Python Flask + SQLAlchemy + Scikit-Learn** REST backend.

---

## Key Features

- **Session-Based Authentication & Role-Based Access Control (RBAC)**
  - Admin and Doctor portals with Werkzeug PBKDF2 password hashing, account approval controls, and protected API/UI routes.
  - Quick demo credential autofill on the sign-in screen for rapid evaluation.
- **Dynamic Clinical Dashboard & Global Command Palette (`⌘K` / `Ctrl+K`)**
  - Live KPI metrics, clinical visit & AI screening trends, risk distribution chart, recent patients table, and real-time clinical alerts.
- **Full Patient Management (CRUD)**
  - Register, search, filter, edit, and delete patients with auto-generated `PAT-XXXXXXXX` codes, live BMI calculation, assigned clinician tracking, and detailed patient profiles.
- **Medical Records & Vitals Timeline**
  - Log and browse visit encounters with vital signs (BP, blood glucose, temperature, heart rate), symptoms, diagnosis, prescriptions, treatment plans, printable views, and `.txt` export.
- **Real-Time AI Disease Risk Assessment (Scikit-Learn RandomForest)**
  - Interactive clinical biomarker sliders synced with patient vitals, returning risk classification (`Low` / `Medium` / `High`), probability gauge, dynamic contributing factor weights, recommendations, and an auditable prediction history log.
- **Clinical Analytics & Reporting**
  - Live Chart.js dashboards for population demographics, clinician workload, risk stratification, and CSV report export.
- **Admin Command Center & Theme Customization**
  - Approve/revoke/delete doctor accounts, check system & ML model health (`/api/health`), download SQLite database backups, and toggle Dark Mode + persistent Accent Colors.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, React Router v6, Tailwind CSS, Framer Motion, Chart.js (`react-chartjs-2`), Lucide Icons, Zod, React Hook Form, Sonner
- **Backend:** Flask 3, Flask-SQLAlchemy, Flask-Login, Flask-WTF, Flask-Cors, Gunicorn
- **AI / ML:** Scikit-Learn (`RandomForestClassifier`), Pandas, NumPy, Joblib
- **Database:** SQLite (default) or PostgreSQL via `DATABASE_URL`

---

## Local Development Setup

### 1. Install Python Dependencies
```bash
python -m venv venv
# Windows PowerShell: .\venv\Scripts\Activate.ps1
# Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
```

### 2. Install Frontend Dependencies
```bash
npm install
```

### 3. Run Development Servers
In terminal 1 (Flask backend on `http://127.0.0.1:5000`, auto-creates & seeds DB on first run):
```bash
python app.py
```
In terminal 2 (Vite dev server on `http://localhost:3000` with `/api` proxy):
```bash
npm run dev
```
Open **`http://localhost:3000`** in your browser.

---

## Default Seed Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **System Admin** | `admin@ehr.com` | `Admin@123` |
| **Doctor** | `dr.smith@ehr.com` | `Doctor@123` |
| **Doctor** | `dr.johnson@ehr.com` | `Doctor@123` |

---

## Running Tests & Production Build

```bash
# Build React production bundle into dist/
npm run build

# Run pytest suite
python -m pytest -v
```

---

## Deployment

When `dist/` is built via `npm run build`, Flask serves both the React SPA and the `/api/*` REST backend from a single origin.

### Docker
```bash
docker build -t aetheria-ehr .
docker run -p 5000:5000 -e SECRET_KEY="change-me" aetheria-ehr
```

### Gunicorn / PaaS (Render, Railway, Heroku)
- `Procfile` and `render.yaml` are included.
- Set `FLASK_CONFIG=production`, `SECRET_KEY`, and optionally `DATABASE_URL` (PostgreSQL).
- Health check endpoint: `GET /api/health`.
