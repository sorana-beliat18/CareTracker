# CareTracker

CareTracker is a three-member healthcare web application for patient queue
management, treatment plans, and care adherence.

## Member 1 Scope

- MongoDB database configuration
- User and notification schemas
- Registration, login, profile, JWT authentication, and role-based
  authorization
- TOTP two-factor authentication with authenticator-app QR enrollment
- React login, registration, profile, protected routing, navigation, and
  notification bell

## Project Structure

```text
backend/
  src/
    config/
    middleware/
    models/
    routes/
    server.js
frontend/
  src/
    api/
    components/
    pages/
database/
  seed.js
```

## Prerequisites

Install these applications before running the project:

- Node.js 22 or newer
- npm, included with Node.js
- A MongoDB Atlas account
- An existing Atlas database user with read/write access
- Your current IP address allowed by Atlas Network Access

The backend dependency manifest is `backend/package.json`.
The frontend dependency manifest is `frontend/package.json`.
The optional `backend/requirements.txt` file is a readable dependency and
software reference for project reports. For installation, npm always uses
`package.json`, not `requirements.txt`.

Public registration creates patient accounts only. Doctor and receptionist
accounts must be provisioned by a trusted administrator; the demo seed scripts
create local demo accounts for development.

## MongoDB Atlas Setup

1. Open your existing MongoDB Atlas cluster.
2. Open **Security > Database Access**.
3. Create or reuse a database user.
4. Give the user read/write access to the CareTracker database.
5. Open **Security > Network Access**.
6. Add the development computer's current IP address.
7. Wait until network access is active.

Do not create a second cluster. MongoDB collections and databases are created
inside the existing cluster.

## Backend Environment Configuration

In `backend/`, copy `.env.example` to `.env`.

```powershell
cd D:\CareTracker\backend
Copy-Item .env.example .env
notepad .env
```

Set the values:

```env
PORT=5000
MONGODB_URI=mongodb+srv://DATABASE_USERNAME:DATABASE_PASSWORD@YOUR_CLUSTER.mongodb.net/caretracker?retryWrites=true&w=majority
DATABASE_NAME=caretracker
JWT_SECRET=use_a_long_random_secret
FRONTEND_URL=http://localhost:5173
CLINIC_NAME=Spitalul Clinic Județean de Urgență „Pius Brînzeu” Timișoara
CLINIC_ADDRESS=Bulevardul Liviu Rebreanu 156, 300723 Timișoara, Romania
CLINIC_PHONE=0356 433 111
CLINIC_HOURS=Open 24/7
```

Replace `DATABASE_USERNAME` and `DATABASE_PASSWORD` with the database user's
credentials from Atlas **Database Access**. If a password contains reserved URI
characters, URL-encode them before placing it in `MONGODB_URI`.
`CLINIC_NAME`, `CLINIC_ADDRESS`, `CLINIC_PHONE`, and `CLINIC_HOURS` are public
details and can be overridden for another deployment. The clinic page links
to Google Maps directions using the address and does not require a Google Maps
API key.

The public FAQ assistant answers a small curated set of clinic and app questions
in the browser. It does not use an AI model, provide medical advice, send chat
messages to the backend, or store conversation history.

Never commit the `.env` file or paste the database password into screenshots,
source control, or project reports.

## Backend Installation and Start

Open a new terminal:

```powershell
cd D:\CareTracker\backend
npm install
npm run dev
```

Successful startup output:

```text
MongoDB connected: caretracker
CareTracker API listening on http://localhost:5000
```

The API runs at `http://localhost:5000`.

## Create Demo Accounts

Keep the backend running and open a second terminal:

```powershell
cd D:\CareTracker\backend
npm run seed
```

The seed creates:

| Role | Email | Password |
|---|---|---|
| Patient | `patient@caretracker.local` | `CareTracker123!` |
| Receptionist | `reception@caretracker.local` | `CareTracker123!` |
| Doctor | `doctor@caretracker.local` | `CareTracker123!` |

Both seed scripts only add demo accounts that do not already exist. Existing
accounts, notifications, and patient data are preserved. The listed password
is guaranteed only for demo accounts created by that seed run; existing
accounts may have different passwords.

## Two-Factor Authentication

CareTracker uses time-based one-time passwords (TOTP), the same authenticator
app approach as SmartChef.

1. Register with your name, email, password, and role.
2. Scan the displayed QR code with Google Authenticator, Microsoft
   Authenticator, or another TOTP app. You can manually enter the displayed
   setup key if scanning is unavailable.
3. Enter the current six-digit code from the app to enable 2FA and finish
   registration.
4. On later logins, enter your email and password, then enter the current
   six-digit authenticator code.

Existing accounts without 2FA are prompted to enroll the first time they sign
in. The TOTP secret is encrypted in MongoDB using a key derived from
`JWT_SECRET`. Keep that value stable; changing it makes already-enrolled
authenticator secrets unreadable.

API endpoints:

- `POST /api/auth/register` creates the account and returns an MFA setup
  challenge.
- `POST /api/auth/login` checks the password and returns an MFA challenge.
- `POST /api/auth/mfa/verify` verifies the six-digit code and issues the
  authenticated session.
- `GET /api/patients` lists patient accounts for doctors.
- `GET /api/patients/:id/history` returns a doctor's persisted records for one
  patient; `GET /api/patients/me/history` returns the signed-in patient's own
  history.
- `GET /api/doctors` lists doctors available for appointment booking.
- `GET /api/clinic` returns the public clinic name, address, phone, opening
  hours, and Google Maps directions URL.
- `GET` and `POST /api/appointments` list or create appointments. Patients can
  only access their own appointments; doctors see appointments assigned to
  them, and receptionists can manage all appointments.
- `PATCH /api/appointments/:id/status` updates an appointment for its doctor
  or a receptionist.
- `GET /api/queue/live`, `POST /api/queue/join`, `DELETE /api/queue/leave`,
  and receptionist-only `PATCH /api/queue/next` manage the live queue.
- `GET` and `POST /api/checkins` read or save a patient's daily treatment
  check-ins; doctors must provide the patient ID when reading.
- `GET /api/plans/mine` returns a patient's assigned plans, while
  `GET /api/logs/today` and `PATCH /api/logs/:id/toggle` manage today's tasks.

## Frontend Installation and Start

Open a third terminal:

```powershell
cd D:\CareTracker\frontend
npm install
npm run dev
```

The React app runs at `http://localhost:5173`.

Port `5173` is fixed by `vite.config.js`. If it is already occupied, stop the
other process instead of allowing Vite to move the application to `5174`.

Open `http://localhost:5173/login` or
`http://localhost:5173/register`.

## Production Frontend Build

```powershell
cd D:\CareTracker\frontend
npm run build
```

The generated static files are written to `frontend/dist/`.

## Troubleshooting

### MongoDB authentication failed

- Verify `DATABASE_USERNAME` and `DATABASE_PASSWORD` in `backend/.env`.
- Use the database user credentials from Atlas **Database Access**, not the
  Atlas account email and account password.
- If the password is forgotten, edit the Atlas database user and set a new
  password.

### The frontend moves to port 5174

Port `5173` is intentionally fixed. Stop the existing process using port `5173`
and restart Vite:

```powershell
cd D:\CareTracker\frontend
npm run dev
```

### Login says Login failed

1. Confirm `npm run dev` is running in the backend terminal.
2. Open `http://localhost:5000/api/health` and verify it returns status `ok`.
3. Run `npm run seed` inside `backend/`.
4. Refresh `http://localhost:5173/login`.