import type { Person } from '../../_shared/types';

interface GitHubSearchUser {
  login: string;
  html_url: string;
}

interface GitHubUserDetail {
  login: string;
  name: string | null;
  bio: string | null;
  company: string | null;
  location: string | null;
  blog: string | null;
  email: string | null;
  html_url: string;
  public_repos: number;
  followers: number;
}

interface GitHubRepo {
  name: string;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
}

// The GitHub token stays on the server (api/github.ts); the browser never sees it.
function proxyUrl(path: string): string {
  return `/api/github?path=${encodeURIComponent(path)}`;
}

export async function discoverGitHubDevelopers(params: {
  query: string;
  city?: string;
  perPage?: number;
}): Promise<{ ok: true; people: Person[] } | { ok: false; message: string }> {
  const qParts = [params.query.trim() || 'developer'];
  if (params.city && params.city.trim()) {
    qParts.push(`location:${params.city.trim()}`);
  }
  const searchPath = `/search/users?q=${encodeURIComponent(qParts.join(' '))}&per_page=${params.perPage ?? 6}`;

  try {
    const res = await fetch(proxyUrl(searchPath));
    if (!res.ok) {
      return {
        ok: false,
        message:
          res.status === 403 || res.status === 429
            ? 'GitHub API rate limit reached. Try again in a minute.'
            : `GitHub API returned ${res.status}`,
      };
    }
    const data = (await res.json()) as { items?: GitHubSearchUser[] };
    const logins = (data.items ?? []).slice(0, 6);

    const details = await Promise.all(
      logins.map(async (item): Promise<Person | null> => {
        try {
          const [uRes, rRes] = await Promise.all([
            fetch(proxyUrl(`/users/${encodeURIComponent(item.login)}`)),
            fetch(
              proxyUrl(
                `/users/${encodeURIComponent(item.login)}/repos?sort=stars&per_page=4`,
              ),
            ),
          ]);
          if (!uRes.ok) return null;
          const u = (await uRes.json()) as GitHubUserDetail;
          const repos = rRes.ok ? ((await rRes.json()) as GitHubRepo[]) : [];

          const langs = Array.from(
            new Set(
              repos
                .flatMap((r) => [r.language, ...(r.topics ?? [])])
                .filter((x): x is string => Boolean(x)),
            ),
          ).slice(0, 6);

          return {
            id: `gh-${u.login}`,
            name: u.name || u.login,
            headline: u.bio || `GitHub Developer · ${u.public_repos} public repos`,
            role: 'Software Developer',
            company: u.company?.replace(/^@/, '') || undefined,
            city: u.location || params.city || 'India',
            lifeStage: 'young-pro',
            domain: 'tech',
            skills: langs.length > 0 ? langs : ['Open Source'],
            topics: repos.map((r) => r.name).slice(0, 4),
            openness: ['collaboration', 'just-connecting'],
            platforms: [
              {
                platform: 'github',
                handle: u.login,
                url: u.html_url,
                tier: 'T3',
              },
            ],
            signals: [
              {
                kind: 'project',
                text: `${u.public_repos} public repos · ${u.followers} followers on GitHub`,
              },
            ],
            email: u.email ?? undefined,
            strength: 0.25,
          };
        } catch {
          return null;
        }
      }),
    );

    return { ok: true, people: details.filter((p): p is Person => p !== null) };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Unable to reach GitHub REST API.',
    };
  }
}
