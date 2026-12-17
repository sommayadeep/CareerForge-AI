import { NextRequest, NextResponse } from "next/server";
import { readData, writeData } from "@/lib/store";

export async function GET() {
  const data = await readData();
  return NextResponse.json(data.applications);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const data = await readData();
  if (!body.jobId) return NextResponse.json({ error: "jobId is required" }, { status: 400 });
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
  await writeData(data);
  return NextResponse.json(data.applications);
}
