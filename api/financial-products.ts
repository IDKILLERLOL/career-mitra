import type { FinancialProduct } from '../src/features/_shared/types';
import {
  classifyUrlTier,
  runGroundedGeminiJson,
  enforceRateLimit,
  type ApiRequest,
  type ApiResponse,
} from './_geminiGrounding';
import { guardApi } from './_auth';

interface RawFinancialItem {
  title: string;
  issuer: string;
  summary: string;
  product: 'credit-card' | 'savings' | 'investment';
  sourceName?: string;
  sourceUrl?: string;
  facts?: Record<string, string | number>;
  categoryRates?: Record<string, number>;
  annualFee?: number;
  feeWaiverSpend?: number;
  welcomeBenefitValue?: number;
  interestRate?: number;
  minBalance?: number;
  expectedReturnMid?: number;
  riskLevel?: 'low' | 'medium' | 'high';
  lockInMonths?: number;
  highlights?: string[];
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST' });
    return;
  }
  const user = await guardApi(req, res);
  if (!user) return;
  if (!(await enforceRateLimit(req, res, 'financial-products', 20, 60_000, user.uid))) return;

  const body = (req.body ?? {}) as {
    product?: 'credit-card' | 'savings' | 'investment';
    query?: string;
  };
  const product = body.product ?? 'credit-card';
  const query = (body.query ?? '').trim();
  const today = new Date().toISOString().slice(0, 10);

  const prompt = `Search the web for REAL, currently offered Indian ${product} financial products as of ${today}.
User focus: "${query || product}".
Return ONLY a JSON array of 4 real Indian ${product} products with accurate current rates/fees from official issuer pages or BankBazaar/ET Money.
Schema per item:
{
  "title": string,
  "issuer": string,
  "summary": string,
  "product": "${product}",
  "sourceName": string,
  "sourceUrl": string (real https:// URL),
  "facts": Record<string, string|number>,
  "categoryRates": { "groceries": number, "travel": number, "dining": number, "utilities": number, "shopping": number } (decimal e.g. 0.05 for 5%, credit-card only),
  "annualFee": number (INR, credit-card only),
  "feeWaiverSpend": number (INR/yr, credit-card only),
  "welcomeBenefitValue": number (INR, credit-card only),
  "interestRate": number (% p.a., savings only),
  "minBalance": number (INR, savings only),
  "expectedReturnMid": number (% p.a., investment only),
  "riskLevel": "low"|"medium"|"high" (investment only),
  "lockInMonths": number (investment only),
  "highlights": string[]
}`;

  const result = await runGroundedGeminiJson<RawFinancialItem[]>(prompt, process.env.GEMINI_API_KEY);
  if (!result.ok) {
    res.status(result.status).json({ error: result.code, message: result.message });
    return;
  }

  const items: FinancialProduct[] = (Array.isArray(result.data) ? result.data : [])
    .filter((r) => r.title && r.issuer)
    .map((r, idx) => {
      const fallbackUrl =
        result.groundingUrls[idx]?.url ??
        result.groundingUrls[0]?.url ??
        'https://www.google.com/search?q=' + encodeURIComponent(r.title);
      const url = r.sourceUrl && r.sourceUrl.startsWith('http') ? r.sourceUrl : fallbackUrl;
      return {
        id: `live-fin-${product}-${Date.now()}-${idx}`,
        category: 'financial',
        product,
        title: r.title,
        org: r.issuer,
        issuer: r.issuer,
        summary: r.summary || r.title,
        domain: 'finance',
        tags: [product, r.issuer.toLowerCase()],
        source: {
          name: r.sourceName || new URL(url).hostname,
          tier: classifyUrlTier(url),
          url,
          asOf: today,
          note: 'Live search summary — verify latest terms on issuer site. Not financial advice.',
        },
        facts: r.facts ?? {},
        categoryRates: r.categoryRates,
        annualFee: r.annualFee,
        feeWaiverSpend: r.feeWaiverSpend,
        welcomeBenefitValue: r.welcomeBenefitValue,
        interestRate: r.interestRate,
        minBalance: r.minBalance,
        expectedReturnMid: r.expectedReturnMid,
        riskLevel: r.riskLevel,
        lockInMonths: r.lockInMonths,
        highlights: r.highlights,
      };
    });

  res.status(200).json({ items, asOf: today });
}
