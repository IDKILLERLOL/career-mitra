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

export function enforceRateLimit(req: ApiRequest, res: ApiResponse, bucket: string, limit = 20, windowMs = 60_000) {
  const forwarded = req.headers?.["x-forwarded-for"];
  const identity = Array.isArray(forwarded) ? forwarded[0] : forwarded || req.headers?.["user-agent"] || "unknown";
  const key = `${bucket}:${identity}`;
  const now = Date.now();
  const recent = (rateBuckets.get(key) || []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    res.status(429).json({ error: "RATE_LIMITED", message: "Too many requests. Please try again later." });
    return false;
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  return true;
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

export async function runGroundedGeminiJson<T>(
  prompt: string,
  apiKey: string | undefined,
): Promise<{ ok: true; data: T; groundingUrls: { url: string; title: string }[] } | { ok: false; code: string; status: number; message: string }> {
  if (!apiKey || !apiKey.trim()) {
    return {
      ok: false,
      code: 'MISSING_GEMINI_KEY',
      status: 503,
      message: 'GEMINI_API_KEY is not configured in .env. Add GEMINI_API_KEY to enable live grounded discovery.',
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      tools: [{ google_search: {} }],
      generationConfig: {
        temperature: 0.2,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    return {
      ok: false,
      code: 'GEMINI_UPSTREAM_ERROR',
      status: response.status,
      message: `Gemini API returned ${response.status}: ${errText.slice(0, 220)}`,
    };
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

  // Extract JSON block from response
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const firstBrace = cleaned.search(/[\[{]/);
  const lastBrace = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
  if (firstBrace === -1 || lastBrace === -1) {
    return {
      ok: false,
      code: 'PARSE_ERROR',
      status: 502,
      message: 'Live search completed, but structured JSON could not be parsed from the response.',
    };
  }

  try {
    const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    return { ok: true, data: parsed, groundingUrls };
  } catch {
    return {
      ok: false,
      code: 'PARSE_ERROR',
      status: 502,
      message: 'Live search returned malformed JSON.',
    };
  }
}
