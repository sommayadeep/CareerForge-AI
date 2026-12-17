import type { CareerProfile, Job, Match, Repository } from "./store";

const knownSkills = [
  "Python","JavaScript","TypeScript","React","Next.js","Node.js","Java","C++","C#","Go","Rust",
  "SQL","PostgreSQL","MongoDB","Redis","Docker","Kubernetes","AWS","Azure","GCP","Git",
  "Machine Learning","TensorFlow","PyTorch","Scikit-learn","Pandas","NumPy","REST APIs","GraphQL",
  "HTML","CSS","Tailwind","FastAPI","Django","Flask","Spring","Solidity","Hardhat","Linux"
];

export function extractRequirements(text: string) {
  const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const found = knownSkills.filter((skill) =>
    new RegExp(`(^|[^a-zA-Z0-9])${escapeRegExp(skill)}([^a-zA-Z0-9]|$)`, "i").test(text)
  );
  const lines = text.split(/\n|[.;]/).map((line) => line.trim()).filter(Boolean);
  const mandatoryLines = lines.filter((line) =>
    /(required|must|mandatory|minimum|proficien|strong\b.*\bskills?|good knowledge|expertise in)/i.test(line)
  );
  const isPreferredMention = (line: string, skill: string) => {
    const position = line.toLowerCase().indexOf(skill.toLowerCase());
    if (position < 0) return false;
    const context = line.slice(Math.max(0, position - 60), position + skill.length + 60);
    return /(preferred|nice to have|bonus|desirable|preferably)/i.test(context);
  };
  const mandatory = Array.from(new Set([
    ...mandatoryLines.flatMap((line) =>
      found.filter((skill) =>
        line.toLowerCase().includes(skill.toLowerCase()) && !isPreferredMention(line, skill)
      )
    ),
  ]));
  const preferred = found.filter((skill) => !mandatory.includes(skill));
  return { requirements: found, mandatory, preferred };
}

export function calculateMatch(profile: CareerProfile, repositories: Repository[], job: Job): Match {
  const profileText = [
    ...profile.skills,
    ...profile.experience,
    ...profile.projects,
    ...repositories.flatMap((repo) => [repo.language, ...repo.languages, ...repo.topics, repo.description]),
  ].filter(Boolean).join(" ").toLowerCase();

  const matched = job.requirements.filter((requirement) =>
    profileText.includes(requirement.toLowerCase())
  );
  const missing = job.requirements.filter((requirement) => !matched.includes(requirement));
  const technicalScore = job.requirements.length
    ? Math.round((matched.length / job.requirements.length) * 100)
    : 70;

  const relevantProjects = repositories
    .filter((repo) => {
      const repoText = [repo.name, repo.description, repo.language, ...repo.languages, ...repo.topics].join(" ").toLowerCase();
      return matched.some((skill) => repoText.includes(skill.toLowerCase()));
    })
    .slice(0, 5)
    .map((repo) => repo.name);
  const projectScore = relevantProjects.length ? Math.min(100, 60 + relevantProjects.length * 10) : 30;
  const experienceScore = profile.experience.length ? 75 : 45;
  const educationText = `${profile.education} ${profile.cgpa} ${profile.graduationYear}`.trim();
  const educationScore = educationText ? 85 : 50;
  const preferencesScore = 80;
  const score = Math.round(
    technicalScore * 0.30 +
    projectScore * 0.25 +
    experienceScore * 0.20 +
    educationScore * 0.15 +
    preferencesScore * 0.10
  );

  const eligibilityFlags = job.mandatory
    .filter((requirement) => missing.includes(requirement))
    .map((requirement) => `Mandatory requirement not found or not verified: ${requirement}`);

  return {
    jobId: job.id,
    score,
    categoryScores: [
      { label: "Technical skills", score: technicalScore },
      { label: "Relevant projects", score: projectScore },
      { label: "Experience", score: experienceScore },
      { label: "Education", score: educationScore },
      { label: "Preferences", score: preferencesScore },
    ],
    matched,
    missing,
    relevantProjects,
    eligibilityFlags,
  };
}
