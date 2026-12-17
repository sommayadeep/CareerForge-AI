import { NextRequest } from "next/server";
import { readData, writeData } from "@/lib/store";
import { calculateMatch, extractRequirements } from "@/lib/match";
import { getAuthenticatedClient, privateJson } from "@/lib/supabase/server";

export async function GET() {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const data = await readData(auth.supabase, auth.userId);
  return privateJson({ jobs: data.jobs, matches: data.matches });
}

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const body = await request.json();
  const description = String(body.description ?? "");
  if (!description.trim()) {
    return privateJson({ error: "Job description is required" }, { status: 400 });
  }
  const extracted = extractRequirements(description);
  const data = await readData(auth.supabase, auth.userId);
  const job = {
    id: crypto.randomUUID(),
    title: String(body.title || "Untitled role"),
    company: String(body.company || "Unknown company"),
    location: String(body.location || "Not specified"),
    workType: String(body.workType || "Not specified"),
    description,
    requirements: extracted.requirements,
    mandatory: extracted.mandatory,
    preferred: extracted.preferred,
    applyUrl: String(body.applyUrl || ""),
    createdAt: new Date().toISOString(),
  };
  data.jobs.unshift(job);
  data.matches[job.id] = calculateMatch(data.profile, data.repositories, job);
  await writeData(auth.supabase, auth.userId, data);
  return privateJson({ job, match: data.matches[job.id] });
}
