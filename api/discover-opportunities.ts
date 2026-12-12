import type { Opportunity, OpportunityCategory } from '../src/features/_shared/types';
import {
  classifyUrlTier,
  normalizeDomain,
  runGroundedGeminiJson,
  enforceRateLimit,
  type ApiRequest,
  type ApiResponse,
} from './_geminiGrounding.js';
import { guardApi } from './_auth.js';

interface RawOppItem {
  title: string;
  org: string;
  summary: string;
  domain?: string;
  tags?: string[];
  sourceName?: string;
  sourceUrl?: string;
  deadline?: string;
  city?: string;
  remote?: boolean;
  // category-specific
  award?: string;
  educationLevel?: string;
  field?: string[];
  incomeMax?: number;
  role?: string;
  experience?: 'internship' | 'fresher' | '1-3y' | '3+y';
  stipendMin?: number;
  stipendMax?: number;
  requiredSkills?: string[];
  provider?: string;
  free?: boolean;
  auditFree?: boolean;
  hours?: number;
  skillsTaught?: string[];
  kind?: 'hackathon' | 'workshop' | 'fest' | 'webinar';
  mode?: 'online' | 'offline' | 'hybrid';
  startsAt?: string;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST' });
    return;
  }
  const user = await guardApi(req, res);
  if (!user) return;
  if (!(await enforceRateLimit(req, res, 'discover-opportunities', 20, 60_000, user.uid))) return;

  const body = (req.body ?? {}) as {
    category?: OpportunityCategory;
    query?: string;
    stage?: string;
    city?: string;
    skills?: string[];
  };

  const category = body.category ?? 'scholarship';
  const query = (body.query ?? '').trim();
  const stage = body.stage ?? 'student';
  const city = body.city ?? 'India';
  const skills = Array.isArray(body.skills) ? body.skills.slice(0, 8).join(', ') : '';

  const today = new Date().toISOString().slice(0, 10);
  const prompt = `Search the web for REAL, currently active Indian ${category} opportunities (today is ${today}).
User context: life stage=${stage}, city=${city}, skills=${skills || 'general'}, search query="${query || category}".
Return ONLY a JSON array of up to 6 real items found via Google Search. Every item MUST have a real verifiable sourceUrl from search results.
Schema per item:
{
  "title": string,
  "org": string,
  "summary": string (1-2 factual sentences),
  "domain": "tech"|"finance"|"design"|"product"|"medical"|"learning"|"business",
  "tags": string[],
  "sourceName": string,
  "sourceUrl": string (must be https://...),
  "deadline": "YYYY-MM-DD" or null,
  "city": string or null,
  "remote": boolean,
  "award": string (for scholarship),
  "educationLevel": string (for scholarship),
  "field": string[] (for scholarship),
  "incomeMax": number (INR, for scholarship, optional),
  "role": string (for job),
  "experience": "internship"|"fresher"|"1-3y"|"3+y" (for job),
  "requiredSkills": string[] (for job),
  "provider": string (for course),
  "free": boolean (for course),
  "auditFree": boolean (for course),
  "hours": number (for course),
  "skillsTaught": string[] (for course),
  "kind": "hackathon"|"workshop"|"fest"|"webinar" (for event),
  "mode": "online"|"offline"|"hybrid" (for event),
  "startsAt": ISO string (for event)
}`;

  const result = await runGroundedGeminiJson<RawOppItem[]>(prompt, process.env.GEMINI_API_KEY);
  if (!result.ok) {
    res.status(result.status).json({ error: result.code, message: result.message });
    return;
  }

  const items: Opportunity[] = (Array.isArray(result.data) ? result.data : [])
    .filter((r) => r.title && r.org)
    .map((r, idx): Opportunity => {
      const fallbackUrl = result.groundingUrls[idx]?.url ?? result.groundingUrls[0]?.url ?? 'https://www.google.com/search?q=' + encodeURIComponent(r.title);
      const url = r.sourceUrl && r.sourceUrl.startsWith('http') ? r.sourceUrl : fallbackUrl;
      const tier = classifyUrlTier(url);
      const base = {
        id: `live-${category}-${Date.now()}-${idx}`,
        title: r.title,
        org: r.org,
        summary: r.summary || r.title,
        domain: normalizeDomain(r.domain),
        tags: Array.isArray(r.tags) ? r.tags : [],
        source: {
          name: r.sourceName || new URL(url).hostname,
          tier,
          url,
          asOf: today,
        },
        deadline: r.deadline ?? undefined,
        city: r.city ?? undefined,
        remote: r.remote ?? true,
      };

      if (category === 'scholarship') {
        return {
          ...base,
          category: 'scholarship',
          field: Array.isArray(r.field) ? r.field : ['General'],
          educationLevel: r.educationLevel || 'Undergraduate',
          incomeMax: typeof r.incomeMax === 'number' ? r.incomeMax : undefined,
          award: r.award || 'See official portal',
          eligibilityNotes: ['Verify exact eligibility criteria on the official source portal.'],
        };
      }
      if (category === 'job') {
        return {
          ...base,
          category: 'job',
          role: r.role || r.title,
          experience: r.experience ?? 'internship',
          stipendMin: r.stipendMin,
          stipendMax: r.stipendMax,
          requiredSkills: Array.isArray(r.requiredSkills) ? r.requiredSkills : [],
          board: url.includes('linkedin')
            ? 'linkedin'
            : url.includes('internshala')
              ? 'internshala'
              : url.includes('naukri')
                ? 'naukri'
                : 'company',
        };
      }
      if (category === 'course') {
        return {
          ...base,
          category: 'course',
          provider: r.provider || r.org,
          free: Boolean(r.free),
          auditFree: Boolean(r.auditFree ?? r.free),
          hours: typeof r.hours === 'number' ? r.hours : undefined,
          skillsTaught: Array.isArray(r.skillsTaught) ? r.skillsTaught : [],
        };
      }
      return {
        ...base,
        category: 'event',
        kind: r.kind ?? 'hackathon',
        mode: r.mode ?? 'online',
        startsAt: r.startsAt || new Date(Date.now() + 7 * 86400000).toISOString(),
        platform: url.includes('devfolio')
          ? 'devfolio'
          : url.includes('unstop')
            ? 'unstop'
            : url.includes('linkedin')
              ? 'linkedin'
              : 'college',
      };
    });

  res.status(200).json({ items, asOf: today, groundingCount: result.groundingUrls.length });
  } catch (err) {
    console.error('[discover-opportunities] unhandled error:', err);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: err instanceof Error ? err.message : 'Live search failed on the server.',
    });
  }
}
