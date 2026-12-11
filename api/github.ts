interface ApiRequestLike {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ApiResponseLike {
  status: (code: number) => {
    json: (payload: unknown) => void;
    setHeader?: (name: string, value: string) => void;
    end?: () => void;
  };
  setHeader?: (name: string, value: string) => void;
}

// Only allow the read-only GitHub endpoints the app actually uses.
const SEARCH_RE = /^\/search\/users(\?[^#]*)?$/;
const USER_RE = /^\/users\/[A-Za-z0-9-]+(\/(repos))?(\?[^#]*)?$/;

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  const raw = req.query?.path;
  const path = Array.isArray(raw) ? raw[0] : raw;

  if (typeof path !== "string" || !(SEARCH_RE.test(path) || USER_RE.test(path))) {
    res.status(400).json({ error: "BAD_PATH" });
    return;
  }

  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    res.status(503).json({ error: "GITHUB_NOT_CONFIGURED" });
    return;
  }

  try {
    const upstream = await fetch(`https://api.github.com${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "CareerMitra",
      },
    });

    const body = await upstream.json().catch(() => ({}));
    // Cache briefly so repeated searches do not burn the rate limit.
    res.setHeader?.("Cache-Control", "public, max-age=60, s-maxage=300");
    res.status(upstream.status).json(body);
  } catch {
    res.status(502).json({ error: "UPSTREAM_ERROR" });
  }
}
