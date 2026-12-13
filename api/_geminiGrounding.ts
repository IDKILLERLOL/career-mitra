import type { Domain, SourceTier } from '../src/features/_shared/types';

export interface ApiRequest {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const rateBuckets = new Map<string, number[]>();
const MAX_BUCKETS = 5_000;

const INCR_SCRIPT =
  "local c = redis.call('INCR', KEYS[1]) " +
  "if c == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end " +
  "return c";

function localHit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (rateBuckets.get(key) || []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    rateBuckets.set(key, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  // Bound memory so spoofed identities cannot grow the map forever.
  if (rateBuckets.size > MAX_BUCKETS) {
    for (const [k, times] of rateBuckets) {
      if (!times.some((time) => now - time < windowMs)) rateBuckets.delete(k);
      if (rateBuckets.size <= MAX_BUCKETS) break;
    }
  }
  return true;
}

async function distributedCount(key: string, windowSec: number): Promise<number | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", INCR_SCRIPT, "1", key, String(windowSec)]),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: number };
    const count = Number(data?.result);
    return Number.isFinite(count) ? count : null;
  } catch {
    return null;
  }
}

export async function enforceRateLimit(
  req: ApiRequest,
  res: ApiResponse,
  bucket: string,
  limit = 20,
  windowMs = 60_000,
  identity?: string,
): Promise<boolean> {
  const forwarded = req.headers?.["x-forwarded-for"];
  const realIp = req.headers?.["x-real-ip"];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded || realIp;
  // Never fall back to a client-controlled header (User-Agent) for identity:
  // it lets callers mint unlimited rate-limit buckets.
  const id = identity || (typeof raw === "string" && raw.trim()) || "unknown";
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
  const key = `careermitra:rl:${bucket}:${windowSec}:${id}`;

  // Prefer a shared store (Upstash Redis) so limits hold across serverless
  // instances. Fall back to per-instance memory when it is not configured.
  const distributed = await distributedCount(key, windowSec);
  const allowed = distributed == null ? localHit(key, limit, windowMs) : distributed <= limit;

  if (!allowed) {
    res.status(429).json({ error: "RATE_LIMITED", message: "Too many requests. Please try again later." });
  }
  return allowed;
}

const T1_DOMAINS = [
  '.gov.in',
  '.nic.in',
  '.ac.in',
  '.edu',
  'scholarships.gov.in',
  'online-inspire.gov.in',
  'nptel.ac.in',
  'swayam.gov.in',
  'explore.skillbuilder.aws',
  'aws.amazon.com',
  'hdfcbank.com',
  'sbicard.com',
  'idfcfirstbank.com',
  'icicipruamc.com',
  'utimf.com',
  'rbi.org.in',
  'sebi.gov.in',
  'careers.google.com',
  'zerodha.com',
];

const T2_DOMAINS = [
  'linkedin.com',
  'internshala.com',
  'naukri.com',
  'coursera.org',
  'edx.org',
  'devfolio.co',
  'unstop.com',
  'vidyasaarathi.co.in',
  'buddy4study.com',
  'bankbazaar.com',
  'etmoney.com',
  'paisabazaar.com',
  'groww.in',
  'reliancescholarships.org',
  'scholarships.reliancefoundation.org',
  'training.linuxfoundation.org',
];

const T3_DOMAINS = [
  'github.com',
  'youtube.com',
  'youtu.be',
  'x.com',
  'twitter.com',
  'medium.com',
  'dev.to',
  'substack.com',
];

export function classifyUrlTier(url: string): SourceTier {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (T1_DOMAINS.some((d) => (d.startsWith('.') ? host.endsWith(d) : host === d || host.endsWith(`.${d}`)))) {
      return 'T1';
    }
    if (T2_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
      return 'T2';
    }
    if (T3_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
      return 'T3';
    }
    return 'T4';
  } catch {
    return 'T4';
  }
}

export function normalizeDomain(raw: string | undefined): Domain {
  const valid: Domain[] = ['tech', 'finance', 'design', 'product', 'medical', 'learning', 'business'];
  if (raw && valid.includes(raw as Domain)) return raw as Domain;
  return 'learning';
}

export interface GroundingChunk {
  web?: { uri?: string; title?: string };
}

export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

const GEMINI_FALLBACK_MODELS = [
  ...(process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : []),
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.5-flash-lite',
].filter((model, index, arr) => arr.indexOf(model) === index);

export async function runGeminiJson<T>(
  input: string | Array<Record<string, unknown>>,
  apiKey: string | undefined,
  options: { useSearch?: boolean } = {},
): Promise<
  | { ok: true; data: T; groundingUrls: { url: string; title: string }[] }
  | { ok: false; code: string; status: number; message: string }
> {
  if (!apiKey || !apiKey.trim()) {
    return {
      ok: false,
      code: 'MISSING_GEMINI_KEY',
      status: 503,
      message: 'GEMINI_API_KEY is not configured in .env.',
    };
  }

  const parts = Array.isArray(input) ? input : [{ text: input }];
  let lastError: { ok: false; code: string; status: number; message: string } = {
    ok: false,
    code: 'GEMINI_REQUEST_FAILED',
    status: 502,
    message: 'All Gemini models failed.',
  };

  for (const model of GEMINI_FALLBACK_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

      const generationConfig: Record<string, unknown> = {
        temperature: 0.25,
      };
      if (!options.useSearch) {
        generationConfig.responseMimeType = 'application/json';
      }
      if (!model.includes('lite')) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const bodyPayload: Record<string, unknown> = {
        contents: [{ role: 'user', parts }],
        generationConfig,
      };
      if (options.useSearch) {
        bodyPayload.tools = [{ google_search: {} }];
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(bodyPayload),
      });

      if (!response.ok) {
        const errText = await response.text();
        lastError = {
          ok: false,
          code: 'GEMINI_UPSTREAM_ERROR',
          status: response.status,
          message: `Gemini API (${model}) returned ${response.status}: ${errText.slice(0, 220)}`,
        };
        continue;
      }

      const json = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
          groundingMetadata?: { groundingChunks?: GroundingChunk[] };
        }>;
      };

      const candidate = json.candidates?.[0];
      const rawText = candidate?.content?.parts?.map((p) => p.text ?? '').join('\n') ?? '';
      const groundingUrls = (candidate?.groundingMetadata?.groundingChunks ?? [])
        .map((c) => ({
          url: c.web?.uri ?? '',
          title: c.web?.title ?? '',
        }))
        .filter((g) => g.url.startsWith('http'));

      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

      const firstBrace = cleaned.search(/[\[{]/);
      const lastBrace = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
      if (firstBrace === -1 || lastBrace === -1) {
        lastError = {
          ok: false,
          code: 'PARSE_ERROR',
          status: 502,
          message: `Structured JSON could not be parsed from ${model} response.`,
        };
        continue;
      }

      const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
      return { ok: true, data: parsed, groundingUrls };
    } catch (error) {
      lastError = {
        ok: false,
        code: 'GEMINI_REQUEST_FAILED',
        status: 502,
        message: error instanceof Error ? `${model}: ${error.message}` : `Gemini (${model}) request failed.`,
      };
      continue;
    } finally {
      clearTimeout(timer);
    }
  }

  return lastError;
}

export async function runGroundedGeminiJson<T>(
  prompt: string,
  apiKey: string | undefined,
): Promise<{ ok: true; data: T; groundingUrls: { url: string; title: string }[] } | { ok: false; code: string; status: number; message: string }> {
  return runGeminiJson<T>(prompt, apiKey, { useSearch: true });
}
