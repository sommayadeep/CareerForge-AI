import type { SupabaseClient } from "@supabase/supabase-js";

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

function normalizeData(data: Partial<Data> | null | undefined): Data {
  return {
    ...defaultData,
    ...data,
    profile: {
      ...defaultData.profile,
      ...data?.profile,
      links: { ...defaultData.profile.links, ...data?.profile?.links },
      skills: data?.profile?.skills ?? [],
      experience: data?.profile?.experience ?? [],
      projects: data?.profile?.projects ?? [],
      certifications: data?.profile?.certifications ?? [],
    },
    repositories: data?.repositories ?? [],
    jobs: data?.jobs ?? [],
    matches: data?.matches ?? {},
    applications: data?.applications ?? [],
    resumeVersions: data?.resumeVersions ?? [],
  };
}

export async function readData(supabase: SupabaseClient, userId: string): Promise<Data> {
  const { data: workspace, error } = await supabase
    .from("career_workspaces")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not load your workspace: ${error.message}`);
  return normalizeData(workspace?.data as Partial<Data> | undefined);
}

export async function writeData(supabase: SupabaseClient, userId: string, data: Data) {
  const { error } = await supabase
    .from("career_workspaces")
    .upsert({ user_id: userId, data, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) throw new Error(`Could not save your workspace: ${error.message}`);
}
