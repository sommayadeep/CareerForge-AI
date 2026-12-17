import { NextRequest, NextResponse } from "next/server";
import { readData, writeData } from "@/lib/store";
import { calculateMatch, extractRequirements } from "@/lib/match";

export async function GET() {
  const data = await readData();
  return NextResponse.json({ jobs: data.jobs, matches: data.matches });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const description = String(body.description ?? "");
  if (!description.trim()) {
    return NextResponse.json({ error: "Job description is required" }, { status: 400 });
  }
  const extracted = extractRequirements(description);
  const data = await readData();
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
  await writeData(data);
  return NextResponse.json({ job, match: data.matches[job.id] });
}
