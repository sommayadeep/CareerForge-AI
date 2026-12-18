import test from "node:test";
import assert from "node:assert/strict";
import { selectResumeProjects } from "../src/lib/project-selection.ts";

// Short excerpts from public GitHub descriptions, using only scanned fields.
const projects = [
  ["Flight-Management-System", "✈️ AirControl — a full-stack Flight Management System with real-time flight tracking"],
  ["MiniOS", "Interactive C-based operating systems simulator with a Python web dashboard for CPU scheduling"],
  ["Purple-Beans", "Full-stack coffee e-commerce site built during my 2-month internship at Purple Beans Agro Industries."],
  ["Car-Rental-System-", "Java Swing car rental and fleet management app with SQLite JDBC"],
].map(([name, description]) => ({
  name, description, url: "https://github.com/sommayadeep/" + name,
  languages: [], topics: [], bullets: [],
}));

const job = {
  id: "intern", title: "Intern SDE", company: "Namma Yatri",
  description: "Real-time mobility, booking, backend services and infrastructure",
  requirements: ["Redis"], mandatory: ["Redis"], preferred: [],
};

test("ranks mobility projects and accepts short SDE evidence without inventing Redis", () => {
  const selected = selectResumeProjects(projects, job);
  assert.equal(selected[0].name, "Flight-Management-System");
  assert.equal(selected.length, 4);
  for (const project of selected) {
    assert.ok(project.bullets.length);
    assert.doesNotMatch(project.bullets.join(" "), /Redis|✈/);
  }
  assert.equal(selectResumeProjects(projects, { ...job, description: "Redis" }).length, 4);
});

test("a specialist requirement alone doesn't match unrelated projects", () => {
  const specialist = { ...job, title: "Redis administrator", description: "Redis" };
  assert.deepEqual(selectResumeProjects(projects, specialist), []);
});

test("saved bullets work without a GitHub description and direct matches rank first", () => {
  const bullets = ["CPU scheduling and memory allocation"];
  const repo = { ...projects[1], description: "", bullets };
  const role = { ...job, mandatory: ["CPU scheduling"], requirements: ["CPU scheduling"] };
  assert.deepEqual(selectResumeProjects([projects[0], repo], role, 1)[0].bullets, bullets);
});

test("systems evidence outranks a productivity product marketed as an operating system", () => {
  const productivity = {
    ...projects[1], name: "ASTRA-powered-by-AIPOS",
    description: "ASTRA is an agentic AI productivity operating system built with Next.js, FastAPI, LangGraph, and open-source LLMs.",
  };
  assert.equal(selectResumeProjects([productivity, projects[1]], job, 1)[0].name, "MiniOS");
});

test("project skills stay specific to the repository and prioritize matching languages", () => {
  const repo = { ...projects[0], languages: ["TypeScript"], bullets: ["Next.js, FastAPI & Tailwind"] };
  const [selected] = selectResumeProjects([repo], { ...job, requirements: ["TypeScript", "Redis"] });
  assert.deepEqual(selected.skills, ["TypeScript", "Next.js", "FastAPI", "Tailwind"]);
});
