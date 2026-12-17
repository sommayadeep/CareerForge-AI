import { promises as fs } from "fs";
import path from "path";

export type CareerProfile = {
  name: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  summary: string;
  education: string;
  cgpa: string;
  graduationYear: string;
  skills: string[];
  experience: string[];
  projects: string[];
  certifications: string[];
  links: { github: string; linkedin: string; portfolio: string };
};

export type Repository = {
  id: number;
  name: string;
  description: string;
  language: string | null;
  languages: string[];
  topics: string[];
  stars: number;
  updatedAt: string;
  url: string;
};

export type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  workType: string;
  description: string;
  requirements: string[];
  mandatory: string[];
  preferred: string[];
  applyUrl: string;
  createdAt: string;
};

export type Match = {
  jobId: string;
  score: number;
  categoryScores: { label: string; score: number }[];
  matched: string[];
  missing: string[];
  relevantProjects: string[];
  eligibilityFlags: string[];
};

export type Application = {
  id: string;
  jobId: string;
  status: string;
  appliedAt: string | null;
  followUpAt: string | null;
  notes: string;
  resumeVersion: string | null;
  createdAt: string;
};

export type ResumeVersion = {
  id: string;
  jobId: string;
  content: Record<string, unknown>;
  createdAt: string;
};

export type Data = {
  profile: CareerProfile;
  repositories: Repository[];
  jobs: Job[];
  matches: Record<string, Match>;
  applications: Application[];
  resumeVersions: ResumeVersion[];
};

const defaultData: Data = {
  profile: {
    name: "",
    email: "",
    phone: "",
    location: "",
    headline: "",
    summary: "",
    education: "",
    cgpa: "",
    graduationYear: "",
    skills: [],
    experience: [],
    projects: [],
    certifications: [],
    links: { github: "", linkedin: "", portfolio: "" },
  },
  repositories: [],
  jobs: [],
  matches: {},
  applications: [],
  resumeVersions: [],
};

const dataDir = path.join(process.cwd(), "data");
const dataFile = path.join(dataDir, "careerforge.json");

export async function readData(): Promise<Data> {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    const data = JSON.parse(await fs.readFile(dataFile, "utf8")) as Partial<Data>;
    return {
      ...defaultData,
      ...data,
      profile: {
        ...defaultData.profile,
        ...data.profile,
        links: { ...defaultData.profile.links, ...data.profile?.links },
        skills: data.profile?.skills ?? [],
        experience: data.profile?.experience ?? [],
        projects: data.profile?.projects ?? [],
        certifications: data.profile?.certifications ?? [],
      },
      repositories: data.repositories ?? [],
      jobs: data.jobs ?? [],
      matches: data.matches ?? {},
      applications: data.applications ?? [],
      resumeVersions: data.resumeVersions ?? [],
    };
  } catch {
    await writeData(defaultData);
    return structuredClone(defaultData);
  }
}

export async function writeData(data: Data) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2), "utf8");
}
