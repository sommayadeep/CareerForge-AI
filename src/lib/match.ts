import type { CareerProfile, Job, Match, Repository } from "./store";
import { isPreferredSkillMention, matchesSkill } from "./skill-matcher";

const knownSkills = [
  "Python","JavaScript","TypeScript","React","Next.js","Node.js","Java","C++","C#","Go","Rust",
  "SQL","PostgreSQL","MongoDB","Redis","Docker","Kubernetes","AWS","Azure","GCP","Git",
  "Machine Learning","TensorFlow","PyTorch","Scikit-learn","Pandas","NumPy","REST APIs","GraphQL",
  "HTML","CSS","Tailwind","FastAPI","Django","Flask","Spring","Solidity","Hardhat","Linux"
];

const educationLevels = [
  {
    name: "Doctorate",
    jobAliases: ["doctorate", "doctoral degree", "PhD", "Ph.D."],
    profileAliases: ["doctorate", "doctoral degree", "PhD", "Ph.D."],
  },
  {
    name: "Master's degree",
    jobAliases: ["master's degree", "masters degree", "master's", "masters", "M.S. degree", "MS degree", "M.Sc. degree", "MSc degree", "MBA", "M.Tech degree", "MTech degree"],
    profileAliases: ["master's degree", "masters degree", "master's", "masters", "M.S.", "MS", "M.Sc.", "MSc", "MBA", "M.Tech", "MTech"],
  },
  {
    name: "Bachelor's degree",
    jobAliases: ["bachelor's degree", "bachelors degree", "bachelor's", "bachelors", "B.S. degree", "BS degree", "B.Sc. degree", "BSc degree", "B.A. degree", "BA degree", "B.Tech degree", "BTech degree", "B.E. degree", "BE degree"],
    profileAliases: ["bachelor's degree", "bachelors degree", "bachelor's", "bachelors", "B.S.", "BS", "B.Sc.", "BSc", "B.A.", "BA", "B.Tech", "BTech", "B.E.", "BE"],
  },
  {
    name: "Associate degree",
    jobAliases: ["associate degree", "associate's degree", "associates degree"],
    profileAliases: ["associate degree", "associate's degree", "associates degree", "A.A.", "AA", "A.S.", "AS"],
  },
];

function hasAnySkill(text: string, aliases: string[]) {
  return aliases.some((alias) => matchesSkill(text, alias));
}

function scoreCoverage(requirements: string[], evidence: (requirement: string) => boolean) {
  return requirements.length
    ? Math.round((requirements.filter(evidence).length / requirements.length) * 100)
    : null;
}

function repositoryEvidence(repository: Repository) {
  return [
    repository.name,
    repository.description,
    repository.language,
    ...repository.languages,
    ...repository.topics,
    ...repository.bullets,
  ].filter(Boolean).join(" ");
}

export function recognizedSkills(text: string) {
  return knownSkills.filter((skill) => matchesSkill(text, skill));
}

export function extractRequirements(text: string) {
  const found = recognizedSkills(text);
  const lines = text.split(/\n|;|\.(?![a-zA-Z0-9])/).map((line) => line.trim()).filter(Boolean);
  const mandatoryLines = lines.filter((line) =>
    /(required|must|mandatory|minimum|proficien|strong\b.*\bskills?|good knowledge|expertise in)/i.test(line)
  );
  const mandatory = Array.from(new Set(
    mandatoryLines.flatMap((line) =>
      found.filter((skill) => matchesSkill(line, skill) && !isPreferredSkillMention(line, skill))
    )
  ));
  const preferred = found.filter((skill) =>
    !mandatory.includes(skill) && lines.some((line) => matchesSkill(line, skill) && isPreferredSkillMention(line, skill))
  );
  return { requirements: found, mandatory, preferred };
}

export function calculateMatch(profile: CareerProfile, repositories: Repository[], job: Job): Match {
  const requirements = job.requirements;
  const profileEvidence = [
    ...profile.skills,
    profile.summary,
    ...profile.projects,
    ...profile.certifications,
  ].filter(Boolean).join(" ");
  const experienceEvidence = profile.experience.filter(Boolean).join(" ");
  const repositoryEvidenceByRepo = repositories.map(repositoryEvidence);

  const matched = requirements.filter((requirement) =>
    matchesSkill(profileEvidence, requirement) ||
    matchesSkill(experienceEvidence, requirement) ||
    repositoryEvidenceByRepo.some((evidence) => matchesSkill(evidence, requirement))
  );
  const missing = requirements.filter((requirement) => !matched.includes(requirement));
  const technicalScore = profileEvidence.trim()
    ? scoreCoverage(requirements, (requirement) => matchesSkill(profileEvidence, requirement))
    : null;
  const projectScore = repositories.length
    ? scoreCoverage(requirements, (requirement) =>
      repositoryEvidenceByRepo.some((evidence) => matchesSkill(evidence, requirement))
    )
    : null;
  const experienceScore = experienceEvidence.trim()
    ? scoreCoverage(requirements, (requirement) => matchesSkill(experienceEvidence, requirement))
    : null;
  const educationRequirements = educationLevels.filter((level) =>
    hasAnySkill(job.description, level.jobAliases)
  );
  const educationText = profile.education.trim();
  const educationScore = educationRequirements.length && educationText
    ? scoreCoverage(educationRequirements.map((level) => level.name), (name) => {
      const level = educationRequirements.find((item) => item.name === name);
      return level ? hasAnySkill(educationText, level.profileAliases) : false;
    })
    : null;
  const categoryScores = [
    { label: "Technical skills", score: technicalScore, weight: 0.30 },
    { label: "Relevant projects", score: projectScore, weight: 0.25 },
    { label: "Experience", score: experienceScore, weight: 0.20 },
    { label: "Education", score: educationScore, weight: 0.15 },
    { label: "Preferences", score: null, weight: 0 },
  ];
  const assessedCategories = categoryScores.filter(
    (category): category is typeof category & { score: number } => category.score !== null
  );
  const assessedWeight = assessedCategories.reduce((total, category) => total + category.weight, 0);
  const score = assessedWeight
    ? Math.round(assessedCategories.reduce(
      (total, category) => total + category.score * category.weight,
      0
    ) / assessedWeight)
    : null;

  const relevantProjects = repositories
    .filter((repository, index) =>
      requirements.some((requirement) => matchesSkill(repositoryEvidenceByRepo[index], requirement))
    )
    .slice(0, 5)
    .map((repository) => repository.name);
  const eligibilityFlags = job.mandatory
    .filter((requirement) => missing.includes(requirement))
    .map((requirement) => `Mandatory requirement not found or not verified: ${requirement}`);

  return {
    jobId: job.id,
    score,
    categoryScores: categoryScores.map(({ label, score: categoryScore }) => ({
      label,
      score: categoryScore,
    })),
    matched,
    missing,
    relevantProjects,
    eligibilityFlags,
  };
}
