# HireTrail

A full-stack job application tracker with a Kanban board, dashboard statistics and AI tools that score your resume against a job description and draft a cover letter.

**Live demo:** _coming soon_

## Features

- Sign up and log in with JWT authentication and hashed passwords
- Kanban board (Applied, Online Assessment, Interview, Offer, Rejected) with drag and drop
- Application details with notes, follow-up dates and a status timeline
- Dashboard with total applications, interview rate, offers and overdue follow-ups
- Search by company or role and filter by status
- AI match score, matched and missing skills, and resume tips
- AI cover letter draft
- Resume and job description input as pasted text or PDF upload

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL |
| Validation | Zod |
| Auth | JWT, bcrypt |
| Security | Helmet, rate limiting, CORS restriction |
| AI | Google Gemini API |

## Database design

Three tables with foreign keys and indexes:

- `users`: accounts with hashed passwords
- `applications`: each job application, linked to a user
- `status_history`: every status change per application (powers the timeline and the interview-rate statistic through a SQL join)

## API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Create an account |
| POST | `/api/auth/login` | Log in and receive a token |
| GET | `/api/applications` | List applications (`?status=` and `?search=`) |
| POST | `/api/applications` | Add an application |
| GET | `/api/applications/stats` | Dashboard statistics |
| GET | `/api/applications/:id` | One application with its status history |
| PATCH | `/api/applications/:id` | Update an application |
| DELETE | `/api/applications/:id` | Delete an application |
| POST | `/api/ai/match` | Resume and job description match score |
| POST | `/api/ai/cover-letter` | Cover letter draft |

All routes except `/api/auth/*` and `/api/health` require a Bearer token.

## Run locally

1. Install PostgreSQL and create a database named `hiretrail`.
2. Copy `server/.env.example` to `server/.env` and fill in the values.
3. Copy `client/.env.example` to `client/.env`.
4. Start the backend:

```bash
cd server
npm install
npm run db:init
npm run dev
```

5. Start the frontend in a second terminal:

```bash
cd client
npm install
npm run dev
```

6. Open http://localhost:5173
