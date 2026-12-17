import { NextRequest } from "next/server";
import { readData } from "@/lib/store";
import { calculateMatch, extractRequirements } from "@/lib/match";
import { isJobCreateBody, readJsonBody } from "@/lib/api-validation";
import { getAuthenticatedClient, privateJson } from "@/lib/supabase/server";
import { commitWorkspace, readWorkspaceForMutation, versionedJson } from "@/lib/workspace-version";

export async function GET() {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const data = await readData(auth.supabase, auth.userId);
  const matches = Object.fromEntries(data.jobs.map((job) => [
    job.id,
    calculateMatch(data.profile, data.repositories, job),
  ]));
  return privateJson({ jobs: data.jobs, matches });
}

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const parsed = await readJsonBody(request, isJobCreateBody, "job details");
  if (!parsed.ok) return privateJson({ error: parsed.error }, { status: parsed.status });
  const versioned = await readWorkspaceForMutation(request, auth.supabase, auth.userId);
  if (!versioned.ok) return versioned.response;
  const body = parsed.value;
  const description = body.description;
  const extracted = extractRequirements(description);
  const job = {
    id: crypto.randomUUID(),
    title: body.title?.trim() || "Untitled role",
    company: body.company?.trim() || "Unknown company",
    location: body.location?.trim() || "Not specified",
    workType: body.workType?.trim() || "Not specified",
    description,
    requirements: extracted.requirements,
    mandatory: extracted.mandatory,
    preferred: extracted.preferred,
    applyUrl: body.applyUrl?.trim() || "",
    createdAt: new Date().toISOString(),
  };
  const data = versioned.workspace.data;
  data.jobs.unshift(job);
  data.matches[job.id] = calculateMatch(data.profile, data.repositories, job);
  const saved = await commitWorkspace(auth.supabase, auth.userId, versioned.workspace);
  if (!saved.ok) return saved.response;
  return versionedJson({ job, match: data.matches[job.id] }, saved.revision);
}
