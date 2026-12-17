# CareerForge AI

CareerForge AI is a local-first career workspace for managing a verified career profile, scanning GitHub evidence, analysing job descriptions, calculating explainable job matches, generating tailored resumes, exporting one-page LaTeX/PDF files, and tracking applications.

## Run locally

```bash
cd careerforge-ai
npm install
npm run dev
```

Open http://localhost:3000.

## MVP workflow

1. Create or import a career profile.
2. Scan public GitHub repositories or provide an authorised token.
3. Paste a job description and calculate the match.
4. Generate and review a job-specific resume.
5. Export the resume as a one-page PDF or download its LaTeX source.
6. Save and update the application.

## Storage

Local application data is stored in `data/careerforge.json`. No paid AI or database service is required.
