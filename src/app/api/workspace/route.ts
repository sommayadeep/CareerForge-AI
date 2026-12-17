import { calculateMatch } from "@/lib/match";
import { selectResumeProjects } from "@/lib/project-selection";
import type { ResumeContent } from "@/lib/resume-latex";
import { getAuthenticatedClient } from "@/lib/supabase/server";
import { versionedJson } from "@/lib/workspace-version";
import { readWorkspace } from "@/lib/store";

export async function GET() {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;

  const workspace = await readWorkspace(auth.supabase, auth.userId);
  const { data } = workspace;
  const matches = Object.fromEntries(data.jobs.map((job) => [
    job.id,
    calculateMatch(data.profile, data.repositories, job),
  ]));
  const resumes = data.resumeVersions.map((resume) => {
    const job = data.jobs.find((item) => item.id === resume.jobId);
    const content = resume.content as ResumeContent;
    return {
      ...resume,
      content: {
        ...content,
        projects: job ? selectResumeProjects(data.repositories, job, 4, data.jobs) : [],
      },
    };
  });

  return versionedJson({
    profile: data.profile,
    repositories: data.repositories,
    jobs: data.jobs,
    matches,
    applications: data.applications,
    resumes,
  }, workspace.revision);
}
