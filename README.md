# DevOS: Developer Second Brain

An offline-first workspace for developers to learn, practise, build and revise in one place.

![Next.js](https://img.shields.io/badge/Next.js-14.2.5-black?logo=next.js)
![React](https://img.shields.io/badge/React-18.3.1-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5.4-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7.9.1-2D3748?logo=prisma)
![License](https://img.shields.io/badge/License-MIT-green)

## Contents

- [Overview](#overview)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Database models](#database-models)
- [Deployment](#deployment)
- [Security](#security)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## Overview

Developers often spread their notes, DSA practice, projects, tasks, bookmarks and revision across separate tools. DevOS brings these together and helps answer three questions:

- What should I learn next?
- What am I at risk of forgetting?
- What should I build today?

## Features

| Module | What it does |
| :--- | :--- |
| **Dashboard** | Today's focus, due revisions, pending tasks, study streak and weekly activity |
| **AI Copilot** | Gemini-powered assistant that uses your study schedule, revisions and DSA progress, with an offline fallback |
| **Learning Tracker** | Technology, topic and subtopic hierarchy with confidence, difficulty and hours studied |
| **Spaced Repetition** | Automatic reviews on days 1, 2, 5, 7, 10, 15, 21, 30, 60 and 90 |
| **DSA Vault** | Problems by pattern, with struggle points, key takeaways and revision intervals |
| **Projects** | Status, repository and demo links, tech tags, notes and checklists |
| **Notes** | Markdown notes with tags and attachments |
| **Resource Library** | Bookmarks for docs, articles, videos, repositories and courses |
| **Study Planner** | Daily tasks, estimated hours and calendar view |
| **Focus Timer** | Pomodoro timer (25 / 5 / 15 minutes by default) with session logging |
| **Analytics** | Study hours, topic breakdown, retention rate and DSA mastery |
| **Reminders** | Revision digests and study alerts by email through Resend or SMTP |

## Tech stack

| Area | Technology |
| :--- | :--- |
| Framework | Next.js 14.2.5, React 18.3.1 |
| Language | TypeScript 5.5.4 |
| UI | Tailwind CSS, Radix UI, Framer Motion, Lucide |
| Charts | Recharts |
| Local storage | Dexie.js (IndexedDB) |
| Database | PostgreSQL with Prisma 7.9.1 (`@prisma/adapter-pg`) |
| AI | Google Gemini API |
| Email | Resend, Nodemailer |
| Scheduling | Vercel Cron |

## Architecture

DevOS saves data locally first, so the interface responds immediately. When a connection is available, changes sync to PostgreSQL.

```mermaid
flowchart LR
    UI[Next.js UI] <--> Local[(IndexedDB / Dexie)]
    UI <--> API[API handlers]
    API --> Prisma[Prisma ORM] --> DB[(PostgreSQL)]
    API --> Gemini[Google Gemini]
    API --> Mail[Resend / SMTP]
```

### Sync flow

```mermaid
sequenceDiagram
    participant User
    participant Local as IndexedDB
    participant API as /api/sync
    participant DB as PostgreSQL

    User->>Local: Create or update a record
    Local-->>User: Instant UI update
    Local->>API: Send pending changes when online
    API->>DB: Upsert in a transaction
    DB-->>API: Confirmation
    API-->>Local: Synced state and remote updates
```

## Project structure

The app and server are separate npm workspaces.

```text
devos/
├── app/
│   └── src/pages/     # Next.js screens and shared layout
├── server/
│   ├── src/           # API feature handlers
│   └── prisma/        # schema.prisma and seed.ts
├── scripts/           # Build compatibility patch
└── package.json       # Root scripts
```

Requests to `/api` pass through a shared entry point to the handlers in `server/src`.

## Getting started

### Prerequisites

- Node.js 20.19+, 22.12+ or 24+
- npm 9+
- PostgreSQL (local, Supabase, Neon or Railway)

### Installation

Run all commands from the repository root.

```bash
git clone https://github.com/abhigoud098/devos.git
cd devos
npm install
cp example.env .env
```

Set your values in `.env`, then create the tables and start the app:

```bash
npm run db:push
npm run db:seed    # optional sample data
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

```env
# Database
DATABASE_URL="postgresql://user:password@host:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://user:password@host:5432/postgres"
NODE_ENV="development"

# AI
AI_API_KEY="your-gemini-api-key"
AI_MODEL="gemini-3.8-flash"

# Email: Resend (recommended)
RESEND_API_KEY="re_your_api_key"
EMAIL_FROM="DevOS <onboarding@resend.dev>"

# Email: SMTP fallback (optional)
EMAIL_HOST="smtp.gmail.com"
EMAIL_PORT="587"
EMAIL_USER="your-email@gmail.com"
EMAIL_PASSWORD="your-app-password"

# Cron protection
CRON_SECRET="a-long-random-secret"
```

Never commit your `.env` file.

## Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the development server |
| `npm run build` | Generate the Prisma client and build for production |
| `npm start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run db:push` | Push the Prisma schema to the database |
| `npm run db:seed` | Seed sample data |
| `npm run db:studio` | Open Prisma Studio on port 5555 |

## Database models

The schema is in [`server/prisma/schema.prisma`](server/prisma/schema.prisma).

| Model | Purpose |
| :--- | :--- |
| `User` | Identity and authentication |
| `LearningTopic`, `RevisionEntry` | Topics and their revision history |
| `DSAProblem` | DSA problem tracking |
| `Project`, `Note`, `ResourceItem` | Projects, notes and bookmarks |
| `PlannerTask`, `StudySession` | Daily tasks and focus sessions |
| `UserPreference`, `RevisionGoal` | Settings and revision targets |
| `PasswordResetToken` | Account recovery |

## Deployment

1. Run `npm run lint` and `npm run build` locally.
2. Push the repository to GitHub and import it into Vercel.
3. Add the environment variables.
4. Deploy. `vercel.json` schedules the `/api/cron/study-reminders` job.

### Windows and OneDrive

Next.js builds inside OneDrive folders can fail with `EINVAL: invalid argument, readlink`. The [`scripts/patch-next.js`](scripts/patch-next.js) script handles this and runs automatically after `npm install`.

## Security

- API keys and database credentials stay on the server.
- Routes verify the session and restrict queries to the signed-in user.
- Request bodies are validated and sanitized.
- Passwords are hashed and reset tokens are stored as hashes.
- AI chat is limited to 20 requests per minute per user.
- Security headers are set in `next.config.mjs`.

## Roadmap

**Completed:** dashboard, learning tracker, spaced revision, local persistence, cloud database, authentication, AI Copilot, study timer.

**In progress:** advanced DSA analytics, project improvements, knowledge graph, advanced search, improved sync.

**Planned:** command palette, global search, keyboard shortcuts, learning heatmap, weak topic detection, AI recommendations, import/export, backups, team collaboration.

## Contributing

1. Fork the repository.
2. Create a branch: `git checkout -b feature/your-feature`
3. Run `npm run lint` and `npm run build`.
4. Commit, push and open a pull request.

## License

Licensed under the MIT License. See [LICENSE](LICENSE).
