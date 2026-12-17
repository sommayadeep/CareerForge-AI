import { NextRequest } from "next/server";
import { readData, writeData } from "@/lib/store";
import { getAuthenticatedClient, privateJson } from "@/lib/supabase/server";

export async function GET() {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const data = await readData(auth.supabase, auth.userId);
  return privateJson(data.applications);
}

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const body = await request.json();
  const data = await readData(auth.supabase, auth.userId);
  if (!body.jobId) return privateJson({ error: "jobId is required" }, { status: 400 });
  if (!data.jobs.some((job) => job.id === body.jobId)) {
    return privateJson({ error: "Job not found" }, { status: 404 });
  }
  const existing = data.applications.find((application) => application.jobId === body.jobId);
  if (existing) {
    Object.assign(existing, body);
  } else {
    data.applications.unshift({
      id: crypto.randomUUID(),
      jobId: body.jobId,
      status: body.status || "Discovered",
      appliedAt: body.appliedAt || null,
      followUpAt: body.followUpAt || null,
      notes: body.notes || "",
      resumeVersion: body.resumeVersion || null,
      createdAt: new Date().toISOString(),
    });
  }
  await writeData(auth.supabase, auth.userId, data);
  return privateJson(data.applications);
}
