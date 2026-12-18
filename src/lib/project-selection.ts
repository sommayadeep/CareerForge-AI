import type { Job, Repository } from "./store";

type Candidate = {
  repo: Repository;
  bullets: string[];
  score: number;
};

const tradingSignals = [
  "electronic trading", "trading", "fintech", "fix protocol", "order routing",
  "futures", "equities", "options", "foreign exchange", "market microstructure",
  "transaction cost analysis", "vwap", "twap", "pov",
];
const forecastingProjectTerms = ["remaining useful life", "rul", "turbofan", "time-series", "time series", "forecast"];

const stopWords = new Set([
  "about", "across", "after", "also", "and", "are", "built", "client", "for", "from",
  "have", "into", "its", "job", "more", "project", "projects", "role", "that", "the",
  "their", "this", "using", "with", "work", "working", "years",
]);
const genericJobTerms = new Set(["engineer", "engineering", "developer", "development", "software", "senior", "junior", "intern", "internship", "sde", "swe"]);
const skillAliases: Record<string, string[]> = {
  "machine learning": [
    "machine learning", "machine-learning", "ml", "classification", "regression",
    "prediction", "predicts", "predictive", "feature selection", "feature-selection",
    "decision tree", "decision trees", "random forest", "gradient boosting",
    "neural network", "k-nearest neighbors", "knn", "rul",
  ],
};
const verifiedProjectBullets: Record<string, string[]> = {
  "feature-selection-leakage-study": [
    "Compared leakage-safe and deliberately leaky feature selection on a 72-sample, 7,128-feature leukemia-expression matrix; the README notes unresolved dataset provenance and redistribution terms.",
    "Fit imputation, scaling, and feature selection on training folds only in the safe pipeline, with a separate deliberately leaky diagnostic control.",
    "Compared ANOVA F-test and mutual-information selection for ID3-style and k-NN classifiers over stratified 3-fold x 5-repeat splits; reports Macro-F1 and balanced accuracy as descriptive results.",
  ],
  "machine-learning-": [
    "Implemented an ID3 decision-tree classifier in Python using the repository's cricket dataset.",
    "Used entropy and information gain to select decision-tree splits.",
    "Predicted whether to play and generated an SVG visualization of the tree.",
  ],
  "turbofan-rul-prediction": [
    "Built Remaining Useful Life prediction using NASA C-MAPSS subsets FD001-FD004, with 21 sensor readings per engine-cycle row.",
    "Implemented shared data loading, target creation, and feature building; compared a Random Forest baseline with tuned HistGradientBoosting.",
    "On FD003, the README reports RMSE 13.3585 to 12.9021 and MAE 7.8894 to 7.7372 for baseline versus improved models.",
  ],
  "binance-futures-testnet-trading-bot": [
    "Built a Python CLI for USDT-M orders on Binance Futures Testnet; it is a testnet tool, not live-market trading.",
    "Supported MARKET and LIMIT orders, validated inputs, and required price plus GTC time-in-force for LIMIT orders.",
    "Separated client, order placement, validation, and logging modules; recorded API requests, responses, and errors in timestamped logs.",
  ],
};

function words(value: string) {
  return value.toLowerCase().match(/[a-z][a-z0-9+#.-]*/g)?.filter((word) => word.length > 2 && !stopWords.has(word)) ?? [];
}

function requirementHit(text: string, skill: string) {
  const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, "i").test(text);
}

function matchesSkill(text: string, skill: string) {
  const aliases = skillAliases[skill.toLowerCase()] ?? [skill];
  return aliases.some((alias) => requirementHit(text, alias));
}

const stackTerms = [
  "TypeScript", "JavaScript", "Python", "Java", "C++", "C#", "Rust", "SQL",
  "Next.js", "React", "FastAPI", "Node.js", "Express", "Django", "Flask", "Spring",
  "PostgreSQL", "SQLite", "MongoDB", "Redis", "Prisma", "Supabase", "Docker",
  "Kubernetes", "AWS", "Tailwind", "Leaflet", "Razorpay", "Swing", "JDBC",
  "GraphQL", "REST APIs", "PyTorch", "TensorFlow", "Scikit-learn",
];

// Use only this project's evidence. A job requirement or profile skill alone
// does not establish that the technology was used in this repository.
function projectSkills(repo: Repository, job: Job) {
  const text = [repo.description, ...repo.bullets, ...repo.topics].join(" ");
  const languages = [...new Set([repo.language, ...repo.languages].filter((v): v is string => Boolean(v)))];
  const detected = stackTerms.filter((term) => requirementHit(text, term));
  if (/\bC(?![+#])\b/.test(text)) detected.push("C");
  const skills = [...new Set([...detected, ...languages])];
  const priorities = new Set([...job.mandatory, ...job.requirements, ...job.preferred].map((s) => s.toLowerCase()));
  return skills.sort((a, b) => Number(priorities.has(b.toLowerCase())) - Number(priorities.has(a.toLowerCase()))).slice(0, 5);
}

function getProjectBullets(repo: Repository) {
  const saved = repo.bullets.map((line) => line.trim()).filter(Boolean);
  if (saved.length) return saved.slice(0, 3);
  const verified = verifiedProjectBullets[repo.name.toLowerCase()];
  if (Array.isArray(verified)) return verified;
  const description = repo.description.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").trim();
  if (description) return description.split(/(?<=[.!?])\s+(?=[A-Z0-9])/).slice(0, 2);

  // Sparse GitHub records can still document a stack without implying features.
  const languages = [...new Set([repo.language, ...repo.languages].filter(Boolean))];
  if (languages.length) return [];
  if (repo.topics.length) return [`Topics: ${repo.topics.slice(0, 5).join(", ")}`];
  return undefined;
}

// Related domains count toward project relevance only, never skill verification.
const projectDomains = [
  { weight: 12, pattern: /\b(mobility|transportation|transit|ride hailing|ridesharing|fleet|car rental|flight management|flight tracking|route planning)\b/g },
  { weight: 4, pattern: /\b(backend|back end|full stack|apis?|fastapi|microservices?|server side|node\.js|postgresql|database|prisma|authentication|checkout|payments?|razorpay|supabase)\b/g },
  { weight: 7, pattern: /\b(systems programming|operating systems? simulator|kernel|cpu scheduling|memory (allocation|management)|concurrency|synchronization|distributed systems?|infrastructure|multithreading|paging)\b/g },
  { weight: 4, pattern: /\b(real time|live tracking|websockets?|streaming|position updates)\b/g },
];

function contextScore(jobText: string, evidence: string) {
  const normalize = (text: string) => text.toLowerCase().replace(/[-_]+/g, " ");
  const role = normalize(jobText);
  const project = normalize(evidence);
  const softwareRole = /\b(sde|swe|software (engineer|developer|development)|backend engineer)\b/.test(role);
  let score = 0;
  for (const { pattern, weight } of projectDomains) {
    const signals = new Set(project.match(pattern));
    if (!signals.size) continue;
    // A specific domain match outranks generic stack overlap. Cap the bonus
    // for distinct supporting details so long descriptions cannot dominate.
    const depth = Math.min(4, signals.size - 1);
    if (role.match(pattern)) score += weight + depth * 2;
    else if (softwareRole) score += 1 + depth;
  }
  return score;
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
  const bullets = getProjectBullets(repo);
  if (!bullets) return undefined;
  const searchText = [
    repo.name, repo.description, repo.language, ...repo.languages, ...repo.topics, ...repo.bullets,
  ].filter(Boolean).join(" ");
  const skills = Array.from(new Set([
    ...job.requirements,
    ...job.mandatory,
    ...job.preferred,
  ].filter(Boolean)));
  const mandatoryHits = job.mandatory.filter((skill) => matchesSkill(searchText, skill)).length;
  const requiredHits = job.requirements
    .filter((skill) => !job.mandatory.includes(skill) && !job.preferred.includes(skill))
    .filter((skill) => matchesSkill(searchText, skill)).length;
  const preferredHits = job.preferred.filter((skill) => matchesSkill(searchText, skill)).length;
  const skillScore = mandatoryHits * 14 + requiredHits * 8 + preferredHits * 4;
  const jobText = [job.title, job.description, ...skills].join(" ");
  const tradingScore = tradingSignals.filter((signal) =>
    requirementHit(jobText, signal) && requirementHit(searchText, signal)
  ).length * 20;
  const forecastingScore = /time[- ]series forecasting|forecasting/i.test(jobText) &&
    forecastingProjectTerms.some((term) => requirementHit(searchText, term)) ? 10 : 0;
  const titleTerms = new Set(words(job.title).filter((word) => !genericJobTerms.has(word)));
  const domainHits = new Set(words(searchText).filter((word) => titleTerms.has(word))).size;

  const score = tradingScore + forecastingScore + skillScore + domainHits * 2 + contextScore(jobText, searchText);
  if (!score) return undefined;
  return { repo, bullets, score };
}

export function selectResumeProjects(repositories: Repository[], job: Job, limit = 4, jobs: Job[] = [job]) {
  const selectionJob = canonicalizeJob(job, jobs);
  const candidates: Candidate[] = repositories
    .filter((repo) => repo.url)
    .map((repo) => scoreRepository(repo, selectionJob))
    .filter((candidate): candidate is Candidate => candidate !== undefined);

  return candidates
    .sort((left, right) => right.score - left.score || left.repo.name.localeCompare(right.repo.name) || left.repo.url.localeCompare(right.repo.url))
    .slice(0, limit)
    .map(({ repo, bullets }) => ({
      name: repo.name,
      description: repo.description,
      skills: projectSkills(repo, selectionJob),
      bullets,
      url: repo.url,
      linkLabel: "GitHub",
    }));
}
