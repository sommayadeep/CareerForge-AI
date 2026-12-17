# CareerForge

**A local-first job matching and resume studio.**

CareerForge helps turn a job description, a verified career profile, and evidence from GitHub repositories into a focused, reviewable, one-page LaTeX resume. It also keeps job matches and application notes together in one workspace.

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
- GitHub REST API for repository metadata
- PDF and DOCX text extraction
- LaTeX resume generation and PDF preview
- Local JSON file storage; no cloud database is required

## Run locally

### Prerequisites

- Node.js 20.9 or later
- npm

### Install and start

```bash
cd careerforge-ai
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
npm run build
```

No environment variables are required. GitHub scanning accepts a username and an optional token in the app.

## Data and privacy

The app stores its profile, repository metadata, jobs, and resume versions in `careerforge-ai/data/careerforge.json`. This file is created locally and excluded from Git. GitHub credentials are used for repository requests and are not written to that data file.

CareerForge is currently designed for single-user local use. It does not provide account authentication, encrypted profile storage, or multi-user data isolation. Do not deploy it publicly with real personal data without adding those protections.

## Repository layout

```text
careerforge-ai/
├── src/app/       # User interface and API routes
├── src/lib/       # Matching, project selection, parsing, and LaTeX generation
├── public/        # Static assets
└── data/          # Local runtime data (not committed)
```
