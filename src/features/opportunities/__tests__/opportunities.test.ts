import { describe, expect, it } from 'vitest';
import {
  ADULT_SEES_EVENTS,
  canAccessWorld,
  getAllowedCategories,
  LIFE_STAGE_MATRIX,
} from '../../_shared/lifeStage';
import { createEmptySignals } from '../../_shared/shellAdapter';
import type { EventOpportunity, FinancialProduct, JobOpportunity, Scholarship } from '../../_shared/types';
import {
  rankCreditCards,
  rankInvestments,
  rankSavingsAccounts,
} from '../services/financialRanker';
import { buildIcsContent } from '../services/icsExport';
import { computeOpportunityMatch } from '../services/matchEngine';

describe('LIFE_STAGE_MATRIX', () => {
  it('enforces stage access and adultSeesEvents flag', () => {
    expect(canAccessWorld('child')).toBe(false);
    expect(getAllowedCategories('child')).toEqual([]);
    expect(getAllowedCategories('student')).toEqual(['scholarship', 'job', 'course', 'event']);
    expect(getAllowedCategories('young-pro')).toEqual(['job', 'course', 'event', 'financial']);
    expect(ADULT_SEES_EVENTS).toBe(true);
    expect(getAllowedCategories('adult')).toEqual(['financial', 'event']);
    expect(LIFE_STAGE_MATRIX.adult.defaultCategory).toBe('financial');
  });
});

describe('Opportunity matchEngine', () => {
  it('scores higher when user skills match requiredSkills', () => {
    const job: JobOpportunity = {
      id: 'j1',
      category: 'job',
      title: 'React Engineer',
      org: 'Acme',
      summary: 'Build React apps',
      domain: 'tech',
      tags: ['react', 'typescript'],
      source: { name: 'Acme Careers', tier: 'T1', url: 'https://example.com', asOf: '2026-12-01' },
      role: 'Frontend',
      experience: '1-3y',
      requiredSkills: ['React', 'TypeScript', 'Docker'],
      board: 'company',
    };

    const low = createEmptySignals('young-pro');
    const high = { ...low, skills: ['React', 'TypeScript', 'Docker'] };

    const lowRes = computeOpportunityMatch(job, low);
    const highRes = computeOpportunityMatch(job, high);

    expect(highRes.score).toBeGreaterThan(lowRes.score);
    expect(highRes.matchedSkills).toEqual(['React', 'TypeScript', 'Docker']);
    expect(highRes.missingSkills).toEqual([]);
  });

  it('flags hard eligibility blocker when income exceeds cap', () => {
    const sch: Scholarship = {
      id: 's1',
      category: 'scholarship',
      title: 'Means Scholarship',
      org: 'Trust',
      summary: 'Support',
      domain: 'learning',
      tags: ['scholarship'],
      source: { name: 'Portal', tier: 'T1', url: 'https://example.gov.in', asOf: '2026-12-01' },
      field: ['Science'],
      incomeMax: 250000,
      educationLevel: 'Class 12',
      award: '₹20,000',
      eligibilityNotes: ['Income <= 2.5L'],
    };

    const user = { ...createEmptySignals('student'), familyIncome: 600000 };
    const res = computeOpportunityMatch(sch, user);
    expect(res.eligible).toBe(false);
    expect(res.blockedBy?.[0]).toContain('income cap');
  });
});

describe('Financial rankers', () => {
  it('ranks credit cards by live spend profile', () => {
    const cards: FinancialProduct[] = [
      {
        id: 'c1',
        category: 'financial',
        product: 'credit-card',
        title: 'Travel & Grocery Card',
        org: 'Bank A',
        issuer: 'Bank A',
        summary: '5% groceries',
        domain: 'finance',
        tags: [],
        source: { name: 'Bank A', tier: 'T1', url: 'https://example.com', asOf: '2026-12-01' },
        facts: {},
        categoryRates: { groceries: 0.05, travel: 0.05, dining: 0.01, utilities: 0.01, shopping: 0.01 },
        annualFee: 500,
        feeWaiverSpend: 100000,
      },
      {
        id: 'c2',
        category: 'financial',
        product: 'credit-card',
        title: 'Flat 1% Card',
        org: 'Bank B',
        issuer: 'Bank B',
        summary: '1% flat',
        domain: 'finance',
        tags: [],
        source: { name: 'Bank B', tier: 'T1', url: 'https://example.com', asOf: '2026-12-01' },
        facts: {},
        categoryRates: { groceries: 0.01, travel: 0.01, dining: 0.01, utilities: 0.01, shopping: 0.01 },
        annualFee: 2000,
      },
    ];

    const ranked = rankCreditCards(cards, {
      monthlyByCategory: { groceries: 15000, travel: 10000, dining: 2000, utilities: 2000, shopping: 2000 },
    });
    expect(ranked[0].product.id).toBe('c1');
    expect(ranked[0].estimatedMonthlyValueInr).toBeGreaterThan(ranked[1].estimatedMonthlyValueInr!);
  });

  it('hard-filters savings accounts above avgMonthlyBalance and investments above horizon', () => {
    const accounts: FinancialProduct[] = [
      {
        id: 'sa1',
        category: 'financial',
        product: 'savings',
        title: 'High AMB Account',
        org: 'Bank',
        issuer: 'Bank',
        summary: 'High AMB',
        domain: 'finance',
        tags: [],
        source: { name: 'Bank', tier: 'T1', url: 'https://example.com', asOf: '2026-12-01' },
        facts: {},
        interestRate: 7,
        minBalance: 200000,
      },
    ];
    const saRanked = rankSavingsAccounts(accounts, {
      monthlyByCategory: { groceries: 0, travel: 0, dining: 0, utilities: 0, shopping: 0 },
      avgMonthlyBalance: 50000,
    });
    expect(saRanked[0].eligible).toBe(false);

    const invs: FinancialProduct[] = [
      {
        id: 'inv1',
        category: 'financial',
        product: 'investment',
        title: 'Long Lock-In',
        org: 'AMC',
        issuer: 'AMC',
        summary: 'Locked',
        domain: 'finance',
        tags: [],
        source: { name: 'AMC', tier: 'T1', url: 'https://example.com', asOf: '2026-12-01' },
        facts: {},
        lockInMonths: 60,
        riskLevel: 'medium',
      },
    ];
    const signals = createEmptySignals('adult');
    signals.spendingProfile!.horizonYears = 2;
    const invRanked = rankInvestments(invs, signals);
    expect(invRanked[0].eligible).toBe(false);
  });
});

describe('ICS export', () => {
  it('generates valid RFC 5545 VCALENDAR output', () => {
    const evt: EventOpportunity = {
      id: 'evt-1',
      category: 'event',
      title: 'FinBuild Hackathon',
      org: 'Devfolio',
      summary: 'Build fintech tools',
      domain: 'tech',
      tags: ['hackathon'],
      source: { name: 'Devfolio', tier: 'T2', url: 'https://devfolio.co', asOf: '2026-12-01' },
      kind: 'hackathon',
      mode: 'online',
      startsAt: '2026-12-26T09:00:00Z',
      platform: 'devfolio',
    };
    const ics = buildIcsContent(evt);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('SUMMARY:FinBuild Hackathon');
    expect(ics).toContain('END:VCALENDAR');
  });
});
