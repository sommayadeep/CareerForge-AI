import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { TexEngine, unpackTarGz } from "glyphtex-engine";
import { selectResumeProjects } from "@/lib/project-selection";
import { readData } from "@/lib/store";
import { buildResumeLatex, type ResumeContent } from "@/lib/resume-latex";

const require = createRequire(path.join(process.cwd(), "package.json"));
let enginePromise: Promise<TexEngine> | undefined;

async function getEngine() {
  enginePromise ??= (async () => {
    const wasm = await fs.readFile(require.resolve("glyphtex-engine/wasm"));
    const bundle = await fs.readFile(require.resolve("glyphtex-engine/bundle"));
    const engine = await TexEngine.load(wasm);
    engine.addFiles(await unpackTarGz(bundle));
    return engine;
  })();
  try {
    return await enginePromise;
  } catch (error) {
    enginePromise = undefined;
    throw error;
  }
}

function compile(engine: TexEngine, tex: string) {
  engine.clearOutputs();
  engine.addFile("careerforge-resume.tex", tex);
  const result = engine.compile({
    entry: "careerforge-resume.tex",
    paper: "a4",
    haltOnError: true,
    shellEscape: false,
    deterministic: true,
  });
  const pdf = result.status === "failed" ? undefined : engine.pdf("careerforge-resume");
  return { result, pdf };
}

async function getPageCount(pdf: Uint8Array) {
  const { PDFParse } = await import("pdf-parse");
  PDFParse.setWorker(path.join(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"));
  const parser = new PDFParse({ data: Buffer.from(pdf) });
  try {
    return (await parser.getInfo()).total;
  } finally {
    await parser.destroy();
  }
}

async function renderPreview(pdf: Uint8Array) {
  const { PDFParse } = await import("pdf-parse");
  PDFParse.setWorker(path.join(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"));
  const parser = new PDFParse({ data: Buffer.from(pdf) });
  try {
    const preview = await parser.getScreenshot({
      desiredWidth: 1600,
      imageBuffer: true,
      imageDataUrl: false,
    });
    const image = preview.pages[0]?.data;
    if (!image?.length) throw new Error("Could not render the resume PDF preview");
    return image;
  } finally {
    await parser.destroy();
  }
}

export async function POST(request: NextRequest) {
  const { resumeId, format } = await request.json();
  if (format !== "pdf" && format !== "tex" && format !== "preview") {
    return NextResponse.json({ error: "Only PDF, preview, and LaTeX exports are supported" }, { status: 400 });
  }

  const data = await readData();
  const resume = data.resumeVersions.find((item) => item.id === resumeId);
  if (!resume) return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  const storedContent = resume.content as ResumeContent;
  const job = data.jobs.find((item) => item.id === resume.jobId);
  const content: ResumeContent = {
    ...storedContent,
    projects: job ? selectResumeProjects(data.repositories, job, 4, data.jobs) : [],
  };
  const source = buildResumeLatex(content);
  const filename = (content.profile.name || "careerforge-resume")
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-|-$/g, "") || "careerforge-resume";

  if (format === "tex") {
    return new NextResponse(source, {
      headers: {
        "Content-Type": "application/x-tex; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}.tex"`,
      },
    });
  }

  try {
    const engine = await getEngine();
    let output = compile(engine, source);
    if (!output.pdf) {
      console.error("LaTeX resume compilation failed", output.result.diagnostics);
      return NextResponse.json({ error: "LaTeX could not compile this resume. Review the profile text and try again." }, { status: 422 });
    }

    let pages = await getPageCount(output.pdf);
    if (pages > 1) {
      output = compile(engine, buildResumeLatex(content, true));
      if (!output.pdf) {
        console.error("Compact LaTeX resume compilation failed", output.result.diagnostics);
        return NextResponse.json({ error: "The resume content could not be fitted onto one page." }, { status: 422 });
      }
      pages = await getPageCount(output.pdf);
    }
    if (pages !== 1) {
      return NextResponse.json({ error: "This resume is too long for one page. Shorten the summary or project descriptions and retry." }, { status: 422 });
    }

    if (format === "preview") {
      const image = await renderPreview(output.pdf);
      return new NextResponse(Buffer.from(image), {
        headers: { "Content-Type": "image/png" },
      });
    }

    return new NextResponse(Buffer.from(output.pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}.pdf"`,
      },
    });
  } catch (error) {
    console.error("Resume PDF export failed", error);
    const message = error instanceof Error ? error.message : "Unknown LaTeX compiler error";
    return NextResponse.json({ error: `LaTeX PDF export failed: ${message}` }, { status: 500 });
  }
}
