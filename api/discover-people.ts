import type { Openness, Person, Platform } from '../src/features/_shared/types';
import {
  classifyUrlTier,
  normalizeDomain,
  runGroundedGeminiJson,
  enforceRateLimit,
  type ApiRequest,
  type ApiResponse,
} from './_geminiGrounding';
import { guardApi } from './_auth';

interface RawPerson {
  name: string;
  headline: string;
  role: string;
  company?: string;
  college?: string;
  city?: string;
  domain?: string;
  skills?: string[];
  topics?: string[];
  profileUrl: string;
  platform?: Platform;
  signalText?: string;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST' });
    return;
  }
  const user = await guardApi(req, res);
  if (!user) return;
  if (!(await enforceRateLimit(req, res, 'discover-people', 20, 60_000, user.uid))) return;

  const body = (req.body ?? {}) as {
    intent?: string;
    city?: string;
    skills?: string[];
  };

  const intent = (body.intent ?? '').trim();
  if (!intent) {
    res.status(400).json({ error: 'MISSING_INTENT', message: 'Provide a search intent or topic.' });
    return;
  }

  const city = body.city ?? 'India';
  const prompt = `Search the web for REAL public professional profiles, mentors, creators, or speakers matching this intent: "${intent}" (location context: ${city}).
Return ONLY a JSON array of up to 6 real public figures/professionals found via Google Search with their real public profile URL (LinkedIn, GitHub, X/Twitter, personal site, or speaker page). Never invent people or URLs.
Schema per item:
{
  "name": string,
  "headline": string,
  "role": string,
  "company": string or null,
  "college": string or null,
  "city": string,
  "domain": "tech"|"finance"|"design"|"product"|"medical"|"learning"|"business",
  "skills": string[],
  "topics": string[],
  "profileUrl": string (real https://...),
  "platform": "linkedin"|"github"|"twitter"|"devfolio"|"unstop",
  "signalText": string (what they publicly posted, built, or spoke about)
}`;

  const result = await runGroundedGeminiJson<RawPerson[]>(prompt, process.env.GEMINI_API_KEY);
  if (!result.ok) {
    res.status(result.status).json({ error: result.code, message: result.message });
    return;
  }

  const people: Person[] = (Array.isArray(result.data) ? result.data : [])
    .filter((r) => r.name && r.profileUrl && r.profileUrl.startsWith('http'))
    .map((r, idx): Person => {
      const tier = classifyUrlTier(r.profileUrl);
      const platform: Platform = r.profileUrl.includes('github.com')
        ? 'github'
        : r.profileUrl.includes('x.com') || r.profileUrl.includes('twitter.com')
          ? 'twitter'
          : r.profileUrl.includes('devfolio')
            ? 'devfolio'
            : r.profileUrl.includes('unstop')
              ? 'unstop'
              : 'linkedin';
      const openness: Openness[] = ['just-connecting'];
      if (intent.toLowerCase().includes('learn') || intent.toLowerCase().includes('mentor')) {
        openness.unshift('mentorship');
      } else if (intent.toLowerCase().includes('build')) {
        openness.unshift('collaboration');
      }

      return {
        id: `live-person-${Date.now()}-${idx}`,
        name: r.name,
        headline: r.headline || r.role,
        role: r.role || 'Professional',
        company: r.company ?? undefined,
        college: r.college ?? undefined,
        city: r.city || city,
        lifeStage: 'young-pro',
        domain: normalizeDomain(r.domain),
        skills: Array.isArray(r.skills) ? r.skills : [],
        topics: Array.isArray(r.topics) ? r.topics : [],
        openness,
        platforms: [{ platform, url: r.profileUrl, tier }],
        signals: r.signalText ? [{ kind: 'post', text: r.signalText }] : [],
        linkedinUrl: platform === 'linkedin' ? r.profileUrl : undefined,
        strength: 0.25,
      };
    });

  res.status(200).json({ people });
}
