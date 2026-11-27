# TalentAssess AI — Automated Recruitment Assessment Simulator

**TalentAssess AI** is a full-stack online technical assessment simulator designed for an automated recruitment workflow powered by **Zoho Recruit** and **AutomationEdge**.

## Architecture & Tech Stack

- **Frontend (`client/`)**: React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Axios, React Router
- **Backend (`server/`)**: Node.js, Express.js, REST APIs, JWT + `x-api-key` authentication, HMAC-SHA256 webhook signing
- **Database (`server/data/talentassess.sqlite`)**: SQLite (via `sql.js` with clean relational schema designed for seamless PostgreSQL migration)

## Quick Start

1. **Install dependencies** (already installed if built via workspace setup):
   ```bash
   npm run install:all
   ```
2. **Environment Configuration**:
   - Backend: `server/.env` (template in `server/.env.example`)
   - Frontend: `client/.env` (template in `client/.env.example`)
3. **Run Backend & Frontend together**:
   ```bash
   npm run dev
   ```
   - Frontend UI: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
4. **Test Demo Candidate Assessment Flow**:
   Open `http://localhost:5173/assessment/demo-bob-daminion-ai-ml` for **Bob DaMinion** (`249064000000417018`) applying for **AI/ML Engineer** (`2490640000000401110`).

## Automated Assessment Rules

- **1 Question per Required Skill**: Dynamically adapts to 3, 4, 5, 6+ skills.
- **100 Total Marks**: Distributed evenly across all questions (e.g., 3 skills = 34/33/33, 4 skills = 25 each, 5 skills = 20 each).
- **Fixed Configuration**: 15 minutes duration, MCQ only (4 options, 1 correct), 1 attempt, **75% inclusive passing cutoff**.
- **Security**: Correct answers are stored on the backend and never exposed via candidate-facing APIs (`GET /api/assessments/:token`).

## AutomationEdge REST APIs

All external integration endpoints accept `x-api-key: <AUTOMATIONEDGE_API_KEY>` (configured in `server/.env`):

- `POST /api/candidates` — Receive engaged candidate records
- `POST /api/jobs` — Receive job openings & required skills
- `POST /api/assessments/assign` — Assign assessment & generate unique invitation URL
- `GET /api/assessments/:token` — Candidate-safe exam questions & timer state
- `POST /api/assessments/:token/submit` — Submit answers, evaluate, and dispatch webhook
- `GET /api/results/:candidateId` — Retrieve detailed result + AutomationEdge JSON payload
- `POST /api/webhooks/automationedge` — Dispatch completed result payload to AutomationEdge

## Running Tests

```bash
npm test
```
