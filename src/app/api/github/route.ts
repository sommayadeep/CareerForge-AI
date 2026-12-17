import { NextRequest } from "next/server";
import { readData, writeData } from "@/lib/store";
import { getAuthenticatedClient, privateJson } from "@/lib/supabase/server";

export async function GET() {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const data = await readData(auth.supabase, auth.userId);
  return privateJson(data.repositories);
}

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const { username, token } = await request.json();
  if (!username?.trim()) {
    return privateJson({ error: "GitHub username is required" }, { status: 400 });
  }

  const headers: HeadersInit = { Accept: "application/vnd.github+json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
    { headers, cache: "no-store" }
  );
  if (!response.ok) {
    return privateJson({ error: "Could not access this GitHub account" }, { status: 502 });
  }

  const repos = await response.json();
  const repositories = await Promise.all(
    repos.map(async (repo: Record<string, unknown>) => {
      let languages: string[] = [];
      try {
        const languageResponse = await fetch(String(repo.languages_url), { headers, cache: "no-store" });
        if (languageResponse.ok) {
          languages = Object.keys(await languageResponse.json());
        }
      } catch {}
      return {
        id: repo.id,
        name: repo.name,
        description: String(repo.description ?? ""),
        language: repo.language ?? null,
        languages,
        topics: Array.isArray(repo.topics) ? repo.topics : [],
        stars: repo.stargazers_count,
        updatedAt: repo.updated_at,
        url: repo.html_url,
      };
    })
  );

  const data = await readData(auth.supabase, auth.userId);
  data.repositories = repositories;
  data.profile.links.github = `https://github.com/${username}`;
  await writeData(auth.supabase, auth.userId, data);
  return privateJson(repositories);
}
