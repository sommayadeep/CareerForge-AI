# RoleYukti

**Career clarity, with strategy.**

RoleYukti helps each person turn job descriptions, career experience, and GitHub project evidence into focused, reviewable, one-page resumes. Each account gets its own private workspace.

> **Transparent by design:** the current app uses deterministic matching rules, not a generative AI model. Its match percentage is a heuristic—not a probability of getting an interview or offer.

## What it does

- **Build a career profile** with skills, experience, education, and links; import profile text from PDF or DOCX resumes.
- **Review GitHub evidence** by scanning repositories and their languages, topics, and descriptions.
- **Compare a role to your profile** using recognized skills from the job description, with matched, missing, and mandatory requirements shown.
- **Prioritize relevant projects** using job-skill overlap and role-specific signals, then include up to four projects in a tailored resume.
- **Review before exporting** with a generated resume preview; download a one-page PDF or its LaTeX source.
- **Track applications** and update their status and notes.

## How matching works

The matcher extracts skills from a predefined vocabulary and compares them with profile text and GitHub repository metadata. The overall score is a weighted heuristic:

| Category | Weight |
| --- | ---: |
| Technical skills | 30% |
| Relevant projects | 25% |
| Experience | 20% |
| Education | 15% |
| Preferences | 10% |

Project selection is a separate ranking step. It gives more weight to mandatory skills than preferred skills, and boosts direct domain matches such as electronic trading or forecasting. Results depend on the quality of the job description, profile, and repository metadata; review them before using a resume.

## Technology

- Next.js App Router, React, and TypeScript
- Supabase Auth and Postgres with row-level security
- GitHub REST API for repository metadata
- PDF and DOCX text extraction
- LaTeX resume generation and PDF preview

## Run locally

### Prerequisites

- Node.js 20.9 or later
- npm
- A Supabase project

### Configure Supabase

1. Create a Supabase project.
2. In the Supabase SQL editor, run [`supabase/migrations/20261217000000_private_workspaces.sql`](./supabase/migrations/20261217000000_private_workspaces.sql).
3. Copy `.env.example` to `.env.local` and set the project URL and publishable key from **Project Settings → API**.
4. In **Authentication → URL Configuration**, set the local site URL to `http://localhost:3000`. Add `http://localhost:3000/**` and your deployed HTTPS domain plus `/**` to the redirect allow list.
5. In **Authentication → Providers → Email**, keep email confirmation enabled for public sign-ups. Configure a production SMTP provider before inviting users; Supabase's default email sender is intended for testing and has strict delivery limits.

The app uses the signed-in user's Supabase session for all API requests. The server verifies the session, and the database enforces ownership through row-level security. Do not add a Supabase service-role key to the app.

## Deploy for multiple users

The app is designed to run as a Node.js Next.js service with Supabase providing authentication and the database.

1. Apply the migration above to the production Supabase project.
2. Import this repository into Vercel and keep the project root set to `.`.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the Vercel project environment for Production.
4. In Supabase **Authentication → URL Configuration**, set the production Site URL and allow `https://your-domain/**`. Keep `http://localhost:3000/**` for local development.
5. Configure a custom SMTP sender for account confirmations and password resets.
6. Deploy, create two test accounts, and verify each sees only its own profile, jobs, repositories, applications, and resumes before inviting users.

Resume upload and export need the PDF.js worker and native canvas package at runtime; export also needs the GlyphTeX WebAssembly engine and TeX bundle. [`next.config.ts`](./next.config.ts) explicitly includes these assets in the Vercel function traces.

Use the public publishable key only. Never put a Supabase service-role key in `NEXT_PUBLIC_*` variables, client code, or this repository. Configure Supabase backups and account recovery before launch.

### Install and start

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
npm run build
```

GitHub scanning accepts a username and an optional personal access token in the app. Tokens are sent to the server for the scan and are not saved to the workspace.

## Data and privacy

Each account's profile, repositories, jobs, matches, applications, and resume versions are stored in that user's row in Supabase Postgres. Row-level security policies restrict reads and writes to `auth.uid()`. API routes independently require a verified signed-in user and never accept a user ID from the browser.

User data is isolated, but this is not end-to-end encrypted storage: the hosted database operator can access stored data. Use a strong Supabase account password, keep provider credentials private, and configure backups and account deletion procedures before inviting users.

Existing data from the previous local-only version is not uploaded automatically. It remains in the local, Git-ignored `data/` directory; import your resume and reconnect repositories after signing into the hosted app.

## Repository layout

```text
src/app/                 # User interface and protected API routes
src/lib/                 # Matching, parsing, storage, and Supabase helpers
supabase/migrations/     # Database schema and row-level security policies
public/                  # Static assets
```
