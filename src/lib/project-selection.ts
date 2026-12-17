import type { Job, Repository } from "./store";
import { matchesSkill } from "./skill-matcher";

type Candidate = {
  name: string;
  description: string;
  bullets: string[];
  url: string;
  linkLabel: string;
  score: number;
};

const stopWords = new Set([
  "about", "across", "after", "also", "and", "are", "built", "client", "for", "from",
  "have", "into", "its", "job", "more", "project", "projects", "role", "that", "the",
  "their", "this", "using", "with", "work", "working", "years",
]);
const genericJobTerms = new Set(["engineer", "engineering", "developer", "development", "software", "senior", "junior"]);

function words(value: string) {
  return value.toLowerCase().match(/[a-z][a-z0-9+#.-]*/g)?.filter((word) => word.length > 2 && !stopWords.has(word)) ?? [];
}

function normalizedText(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
}

function isDuplicatePosting(job: Job, candidate: Job) {
  if (normalizedText(job.title) !== normalizedText(candidate.title)) return false;
  const company = normalizedText(job.company);
  const candidateCompany = normalizedText(candidate.company);
  const shorterCompany = company.length <= candidateCompany.length ? company : candidateCompany;
  const longerCompany = company.length > candidateCompany.length ? company : candidateCompany;
  if (shorterCompany.length < 5 || !longerCompany.startsWith(shorterCompany)) return false;
  if (shorterCompany.length / longerCompany.length < 0.85) return false;

  const description = normalizedText(job.description);
  const candidateDescription = normalizedText(candidate.description);
  const shorterDescription = description.length <= candidateDescription.length ? description : candidateDescription;
  const longerDescription = description.length > candidateDescription.length ? description : candidateDescription;
  return shorterDescription.length >= 120 && longerDescription.includes(shorterDescription);
}

function canonicalizeJob(job: Job, jobs: Job[]) {
  return jobs
    .filter((candidate) => isDuplicatePosting(job, candidate))
    .sort((left, right) =>
      normalizedText(right.description).length - normalizedText(left.description).length ||
      right.requirements.length - left.requirements.length ||
      left.id.localeCompare(right.id)
    )[0] ?? job;
}

function scoreRepository(repo: Repository, job: Job) {
  const bullets = repo.bullets.map((bullet) => bullet.trim()).filter(Boolean);
  const searchText = [
    repo.name, repo.description, repo.language, ...repo.languages, ...repo.topics, ...bullets,
  ].filter(Boolean).join(" ");
  const mandatoryHits = job.mandatory.filter((skill) => matchesSkill(searchText, skill)).length;
  const requiredHits = job.requirements
    .filter((skill) => !job.mandatory.includes(skill) && !job.preferred.includes(skill))
    .filter((skill) => matchesSkill(searchText, skill)).length;
  const preferredHits = job.preferred.filter((skill) => matchesSkill(searchText, skill)).length;
  const skillScore = mandatoryHits * 14 + requiredHits * 8 + preferredHits * 4;
  const titleTerms = new Set(words(job.title).filter((word) => !genericJobTerms.has(word)));
  const domainHits = new Set(words(searchText).filter((word) => titleTerms.has(word))).size;

  if (skillScore === 0 && domainHits === 0) return undefined;
  return {
    name: repo.name,
    description: repo.description,
    bullets,
    url: repo.url,
    linkLabel: "GitHub",
    score: skillScore + domainHits * 2,
  };
}

export function selectResumeProjects(repositories: Repository[], job: Job, limit = 4, jobs: Job[] = [job]) {
  const selectionJob = canonicalizeJob(job, jobs);
  const candidates: Candidate[] = repositories
    .filter((repo) => repo.url)
    .map((repo) => scoreRepository(repo, selectionJob))
    .filter((candidate): candidate is Candidate => Boolean(candidate?.bullets.length));

  return candidates
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name) || left.url.localeCompare(right.url))
    .slice(0, limit)
    .map((candidate) => ({
      name: candidate.name,
      description: candidate.description,
      bullets: candidate.bullets,
      url: candidate.url,
      linkLabel: candidate.linkLabel,
    }));
}
