import { NextRequest } from "next/server";
import { readData, writeData } from "@/lib/store";
import path from "path";
import { parseResumeText } from "@/lib/resume-parser";
import { getAuthenticatedClient, privateJson } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return privateJson({ error: "Resume file is required" }, { status: 400 });
  const bytes = await file.arrayBuffer();
  let text = "";
  if (file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || file.name.endsWith(".docx")) {
    try {
      const mammoth = await import("mammoth");
      text = (await mammoth.extractRawText({ buffer: Buffer.from(bytes) })).value;
    } catch {
      return privateJson({ error: "Could not read the DOCX resume" }, { status: 422 });
    }
  } else if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
    try {
      const pdfModule = await import("pdf-parse");
      pdfModule.PDFParse.setWorker(
        path.join(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs")
      );
      const parser = new pdfModule.PDFParse({ data: Buffer.from(bytes) });
      text = (await parser.getText()).text;
      await parser.destroy();
    } catch {
      return privateJson({ error: "Could not read the PDF resume" }, { status: 422 });
    }
  } else {
    return privateJson({ error: "Only PDF and DOCX files are supported" }, { status: 400 });
  }

  if (!text.trim()) {
    return privateJson({ error: "No selectable text was found. This may be a scanned PDF; try a text-based PDF or DOCX." }, { status: 422 });
  }
  const extracted = parseResumeText(text);
  const data = await readData(auth.supabase, auth.userId);
  const current = data.profile;
  data.profile = {
    ...current,
    ...Object.fromEntries(
      Object.entries(extracted).filter(([, value]) => typeof value === "string" ? value.trim() : value !== undefined)
    ),
    skills: Array.from(new Set([...current.skills, ...(extracted.skills ?? [])])),
    experience: Array.from(new Set([...current.experience, ...(extracted.experience ?? [])])),
    projects: Array.from(new Set([...current.projects, ...(extracted.projects ?? [])])),
    certifications: Array.from(new Set([...current.certifications, ...(extracted.certifications ?? [])])),
    links: { ...current.links, ...extracted.links },
  };
  await writeData(auth.supabase, auth.userId, data);
  return privateJson({
    profile: data.profile,
    extracted: {
      fields: Object.keys(extracted),
      skills: extracted.skills?.length ?? 0,
      experience: extracted.experience?.length ?? 0,
      projects: extracted.projects?.length ?? 0,
      certifications: extracted.certifications?.length ?? 0,
    },
  });
}
