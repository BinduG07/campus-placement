# Campus Placement Management System

A full-stack web application that manages the campus recruitment process. Students apply to jobs, companies post openings and shortlist candidates, and an admin approves users and jobs and tracks placement analytics.

Built with the **MERN** stack: MongoDB, Express, React (TypeScript) and Node.js.

---

## Features

### Student
- Register with USN, year, department, CGPA, skills and a PDF resume
- Browse approved jobs with automatic **eligibility checks** (minimum CGPA, eligible branches, required skills)
- Apply to jobs before the deadline; one application per job
- Track application status: `applied → shortlisted → selected / rejected`
- View interview details (date, mode, venue, notes) and rejection reasons
- Once selected by a company, the student is locked from applying to further jobs
- Request profile updates (sent to the admin for approval) and change password

### Company
- Register and wait for admin approval
- Post jobs with package, location, CGPA cut-off, eligible branches, required skills and deadline
- Edit application deadlines
- Review applicants, shortlist, select or reject (with a reason)
- Schedule interviews

### Admin
- Approve or reject new student and company registrations
- Approve or reject job postings and profile-update requests
- Remove users
- Dashboard analytics: total students and companies, placed students, jobs, applications, department-wise placement percentage and company-wise hiring counts

---

## Tech Stack

| Layer    | Technologies |
| -------- | ------------ |
| Frontend | React 19, TypeScript, React Router, Axios (Create React App) |
| Backend  | Node.js, Express 5, Mongoose 9 |
| Database | MongoDB |
| Auth     | JWT (7-day tokens), bcryptjs password hashing |
| Uploads  | Multer (PDF resumes only) |

---

## Project Structure

```
campus_placement/
├── backend/
│   ├── middleware/
│   │   └── auth.js          # JWT auth + role-based authorize()
│   ├── models/
│   │   ├── users.js         # Student / Company / Admin schema
│   │   └── job.js           # Job + applicants schema
│   ├── routes/
│   │   ├── auth.js          # Register, login, profile, password
│   │   ├── job.js           # Jobs, applications, interviews
│   │   └── admin.js         # Approvals, analytics, user management
│   ├── uploads/             # Uploaded resumes (served at /uploads)
│   └── server.js            # App entry point
└── frontend/
    └── src/
        ├── App.tsx
        ├── AuthScreen.tsx
        ├── StudentDashboard.tsx
        ├── CompanyDashboard.tsx
        ├── AdminDashboard.tsx
        └── types.ts
```

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 18 or later
- [MongoDB](https://www.mongodb.com/try/download/community) running locally, or a MongoDB Atlas connection string

### 1. Clone the repository

```bash
git clone https://github.com/BinduG07/campus-placement.git
cd campus-placement
```

### 2. Set up the backend

```bash
cd backend
npm install
```

Create a `backend/.env` file:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/placementDB
JWT_SECRET=replace_with_a_long_random_string
```

Start the server:

```bash
npm start
```

The API will be available at `http://localhost:5000`. Health check: `GET /api/health`.

### 3. Set up the frontend

In a new terminal:

```bash
cd frontend
npm install
npm start
```

The app opens at `http://localhost:3000`.

To point the frontend at a different backend, create `frontend/.env`:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 4. Create an admin account

Registration with the `admin` role is auto-approved. Send a request once to create your first admin:

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@example.com","password":"admin123","role":"admin"}'
```

Student and company accounts stay `pending` until an admin approves them.

---

## Environment Variables

| Variable            | Where    | Default                                  | Description |
| ------------------- | -------- | ---------------------------------------- | ----------- |
| `PORT`              | backend  | `5000`                                   | API server port |
| `MONGODB_URI`       | backend  | `mongodb://127.0.0.1:27017/placementDB`  | MongoDB connection string |
| `JWT_SECRET`        | backend  | `secretkey`                              | Secret for signing tokens. **Always set this in production.** |
| `REACT_APP_API_URL` | frontend | `http://localhost:5000/api`              | Backend API base URL |

---

## API Overview

All routes except register and login require the header `Authorization: Bearer <token>`.

### Auth: `/api/auth`
| Method | Endpoint           | Access | Description |
| ------ | ------------------ | ------ | ----------- |
| POST   | `/register`        | Public | Register (multipart form, optional `resume` PDF) |
| POST   | `/login`           | Public | Log in and receive a JWT |
| GET    | `/me`              | Any    | Current user |
| GET    | `/companies`       | Any    | Approved companies |
| PUT    | `/profile`         | Any    | Update profile (students and companies need admin approval) |
| PUT    | `/change-password` | Any    | Change password |

### Jobs: `/api/jobs`
| Method | Endpoint                                  | Access           | Description |
| ------ | ----------------------------------------- | ---------------- | ----------- |
| GET    | `/`                                       | Any              | List jobs (with eligibility info for students) |
| POST   | `/create`                                 | Company, Admin   | Create a job |
| PATCH  | `/:jobId/deadline`                        | Company          | Update application deadline |
| POST   | `/:jobId/apply`                           | Student          | Apply to a job |
| GET    | `/student/applications`                   | Student          | My applications |
| PATCH  | `/:jobId/applicants/:studentId`           | Company, Admin   | Set status: shortlisted, selected or rejected |
| PATCH  | `/:jobId/applicants/:studentId/interview` | Company, Admin   | Schedule an interview |

### Admin: `/api/admin` (admin only)
| Method | Endpoint                              | Description |
| ------ | ------------------------------------- | ----------- |
| GET    | `/dashboard`                          | Metrics, pending items, analytics |
| GET    | `/users`                              | All users |
| PATCH  | `/users/:id/approve`                  | Approve a user |
| PATCH  | `/users/:id/profile-update/approve`   | Approve a profile update |
| PATCH  | `/users/:id/profile-update/reject`    | Reject a profile update |
| DELETE | `/users/:id`                          | Remove a user |
| PATCH  | `/jobs/:id/approve`                   | Approve a job |
| PATCH  | `/jobs/:id/reject`                    | Reject a job |

---

## Typical Workflow

1. A company or student registers and is placed in a **pending** state.
2. The admin approves the account.
3. The company posts a job, which the admin approves.
4. Eligible students apply before the deadline.
5. The company shortlists, schedules interviews and selects candidates.
6. The admin monitors placement statistics on the dashboard.

---

## Notes

- Only **PDF** resumes are accepted.
- Uploaded resumes are stored in `backend/uploads/`. Avoid committing real student files to a public repository.
- Never commit your `.env` file. It is already listed in `.gitignore`.

---

## Author

**Bindu G**: [@BinduG07](https://github.com/BinduG07)
