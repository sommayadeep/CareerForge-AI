import type { Repository } from "./store";

type GitHubRepository = {
  id: number;
  name: string;
  owner: { login: string };
  description: string | null;
  language: string | null;
  topics: string[];
  stargazers_count: number;
  updated_at: string;
  html_url: string;
};

export class GitHubScanError extends Error {
  constructor(message: string, readonly status: 429 | 502 = 502) {
    super(message);
    this.name = "GitHubScanError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGitHubRepository(value: unknown): value is GitHubRepository {
  if (!isRecord(value) || !isRecord(value.owner)) return false;
  return Number.isSafeInteger(value.id) &&
    typeof value.name === "string" &&
    typeof value.owner.login === "string" &&
    (value.description === null || typeof value.description === "string") &&
    (value.language === null || typeof value.language === "string") &&
    Array.isArray(value.topics) &&
    value.topics.every((topic) => typeof topic === "string") &&
    Number.isSafeInteger(value.stargazers_count) &&
    typeof value.updated_at === "string" &&
    typeof value.html_url === "string";
}

function githubError(response: Response) {
  const remaining = response.headers.get("x-ratelimit-remaining");
  const retryAfter = response.headers.get("retry-after");
  if (response.status === 429 ||
    (response.status === 403 && (remaining === "0" || retryAfter !== null))) {
    const reset = Number(response.headers.get("x-ratelimit-reset"));
    const retryTime = retryAfter
      ? ` Retry after ${retryAfter} seconds.`
      : Number.isFinite(reset) && reset > 0
        ? ` Retry after ${new Date(reset * 1000).toISOString()}.`
        : "";
    return new GitHubScanError(`GitHub API rate limit reached.${retryTime}`, 429);
  }
  if (response.status === 401) {
    return new GitHubScanError("GitHub rejected the access token. Check it and try again.");
  }
  if (response.status === 403) {
    return new GitHubScanError(
      "GitHub denied the request. If you have reached an API rate limit, add a token or retry later."
    );
  }
  if (response.status === 404) {
    return new GitHubScanError("GitHub user or repository was not found.");
  }
  return new GitHubScanError("GitHub could not complete the repository scan.");
}

async function fetchGitHubJson(url: string, headers: HeadersInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { headers, cache: "no-store" });
  } catch {
    throw new GitHubScanError("Could not reach GitHub. Your previous repository data was preserved.");
  }
  if (!response.ok) throw githubError(response);
  try {
    return await response.json();
  } catch {
    throw new GitHubScanError("GitHub returned an unreadable response. Your previous repository data was preserved.");
  }
}

async function fetchRepositories(username: string, headers: HeadersInit) {
  const repositories: GitHubRepository[] = [];
  for (let page = 1; ; page++) {
    const query = new URLSearchParams({ per_page: "100", page: String(page), sort: "updated" });
    const response = await fetchGitHubJson(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?${query}`,
      headers
    );
    if (!Array.isArray(response) || !response.every(isGitHubRepository)) {
      throw new GitHubScanError("GitHub returned invalid repository data. Your previous repository data was preserved.");
    }
    repositories.push(...response);
    if (response.length < 100) return repositories;
  }
}

async function fetchLanguages(repository: GitHubRepository, headers: HeadersInit) {
  const owner = encodeURIComponent(repository.owner.login);
  const name = encodeURIComponent(repository.name);
  const response = await fetchGitHubJson(
    `https://api.github.com/repos/${owner}/${name}/languages`,
    headers
  );
  if (!isRecord(response) ||
    !Object.values(response).every((count) => typeof count === "number" && Number.isFinite(count) && count >= 0)) {
    throw new GitHubScanError("GitHub returned invalid language data. Your previous repository data was preserved.");
  }
  return Object.keys(response);
}

async function mapWithLimit<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  let failure: unknown;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (failure === undefined) {
      const index = nextIndex++;
      if (index >= items.length) return;
      try {
        results[index] = await mapper(items[index]);
      } catch (error) {
        failure = error;
      }
    }
  });
  await Promise.all(workers);
  if (failure !== undefined) throw failure;
  return results;
}

export async function scanGitHubRepositories(
  username: string,
  token: string | undefined,
  savedBullets: Map<number, string[]>
): Promise<Repository[]> {
  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    ...(token?.trim() ? { Authorization: `Bearer ${token.trim()}` } : {}),
  };
  const githubRepositories = await fetchRepositories(username, headers);
  const languages = await mapWithLimit(githubRepositories, 5, (repo) =>
    fetchLanguages(repo, headers)
  );
  return githubRepositories.map((repo, index) => ({
    id: repo.id,
    name: repo.name,
    description: repo.description ?? "",
    language: repo.language,
    languages: languages[index],
    topics: repo.topics,
    stars: repo.stargazers_count,
    updatedAt: repo.updated_at,
    url: repo.html_url,
    bullets: savedBullets.get(repo.id) ?? [],
  }));
}
