import { NextRequest, NextResponse } from "next/server";
import { readData, writeData } from "@/lib/store";
import { selectResumeProjects } from "@/lib/project-selection";
import type { ResumeContent } from "@/lib/resume-latex";

function splitCertificationItems(items: string[]) {
  return items
    .flatMap((item) => item
      .replace(/\s+(?=Google The Big Code\b)/i, "\n")
      .replace(/\s+(?=\d+(?:st|nd|rd|th) place\b)/i, "\n")
      .split(/\n/))
    .map((item) => item.trim())
    .filter((item, index, all) =>
      item && !all.some((other, otherIndex) =>
        index !== otherIndex && item.length > other.length && item.toLowerCase().includes(other.toLowerCase())
      )
    );
}

export async function GET(request: NextRequest) {
  const jobId = request.nextUrl.searchParams.get("jobId");
  const data = await readData();
  const versions = jobId
    ? data.resumeVersions.filter((resume) => resume.jobId === jobId)
    : data.resumeVersions;
  return NextResponse.json(versions.map((resume) => {
    const job = data.jobs.find((item) => item.id === resume.jobId);
    const content = resume.content as ResumeContent;
    return {
      ...resume,
      content: {
        ...content,
        projects: job ? selectResumeProjects(data.repositories, job, 4, data.jobs) : [],
      },
    };
  }));
}

export async function POST(request: NextRequest) {
  const { jobId } = await request.json();
  if (!jobId) return NextResponse.json({ error: "jobId is required" }, { status: 400 });
  const data = await readData();
  const job = data.jobs.find((item) => item.id === jobId);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  const match = data.matches[jobId];
  const projects = selectResumeProjects(data.repositories, job, 4, data.jobs);

  const resume = {
    id: crypto.randomUUID(),
    jobId,
    content: {
      profile: data.profile,
      title: `${job.title} Resume`,
      summary: data.profile.summary || `Career profile for ${job.title} focused on ${match?.matched.slice(0, 5).join(", ") || "the selected role"}.`,
      skills: Array.from(new Set([
        ...match?.matched ?? [],
        ...data.profile.skills,
      ])),
      experience: data.profile.experience,
      education: data.profile.education,
      projects,
      certifications: splitCertificationItems(data.profile.certifications),
      matchedRequirements: match?.matched ?? [],
      missingRequirements: match?.missing ?? [],
      unsupportedClaims: [] as string[],
    },
    createdAt: new Date().toISOString(),
  };
  data.resumeVersions.unshift(resume);
  await writeData(data);
  return NextResponse.json(resume);
}
