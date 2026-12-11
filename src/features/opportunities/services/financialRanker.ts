import type { FinancialProduct, SpendingProfile, UserSignals } from '../../_shared/types';

export interface RankedFinancialProduct {
  product: FinancialProduct;
  score: number;
  eligible: boolean;
  blockedBy?: string;
  estimatedMonthlyValueInr?: number;
  reasons: string[];
}

export function rankCreditCards(
  cards: FinancialProduct[],
  spend: SpendingProfile,
): RankedFinancialProduct[] {
  const categories = spend.monthlyByCategory;
  const totalMonthly =
    categories.groceries +
    categories.travel +
    categories.dining +
    categories.utilities +
    categories.shopping;
  const annualSpend = totalMonthly * 12;
  const feeTolerance = spend.annualFeeTolerance ?? 2000;

  return cards
    .filter((c) => c.product === 'credit-card')
    .map((card) => {
      const rates = card.categoryRates ?? {
        groceries: 0.01,
        travel: 0.01,
        dining: 0.01,
        utilities: 0.01,
        shopping: 0.01,
      };
      const monthlyReward =
        categories.groceries * (rates.groceries ?? 0.01) +
        categories.travel * (rates.travel ?? 0.01) +
        categories.dining * (rates.dining ?? 0.01) +
        categories.utilities * (rates.utilities ?? 0.01) +
        categories.shopping * (rates.shopping ?? 0.01);

      const annualFee = card.annualFee ?? 0;
      const waiver = card.feeWaiverSpend ?? Infinity;
      const feeWaived = annualSpend >= waiver;
      const netMonthly = Math.max(0, Math.round(monthlyReward - (feeWaived ? 0 : annualFee / 12)));

      const rewardRateScore = totalMonthly > 0 ? Math.min(1, monthlyReward / (totalMonthly * 0.05)) : 0.4;
      const feeFit = feeWaived || annualFee <= feeTolerance ? 1 : Math.max(0.2, 1 - (annualFee - feeTolerance) / 5000);
      const welcomeScore = Math.min(1, (card.welcomeBenefitValue ?? 500) / 3000);

      const score = Math.round(100 * (0.5 * rewardRateScore + 0.3 * feeFit + 0.2 * welcomeScore));

      // Top contributing categories
      const topCats = Object.entries(categories)
        .map(([k, v]) => ({ k, val: v * (rates[k] ?? 0.01) }))
        .sort((a, b) => b.val - a.val)
        .slice(0, 2)
        .map((x) => x.k);

      const reasons = [
        `≈₹${netMonthly.toLocaleString('en-IN')}/month estimated net value on your spend`,
        topCats.length > 0 ? `Strongest rewards on your ${topCats.join(' & ')} spend` : 'Balanced flat reward structure',
        feeWaived
          ? `Annual fee waived at ₹${annualSpend.toLocaleString('en-IN')}/yr spend`
          : `Annual fee: ₹${annualFee.toLocaleString('en-IN')}`,
      ];

      return {
        product: card,
        score,
        eligible: true,
        estimatedMonthlyValueInr: netMonthly,
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function rankSavingsAccounts(
  accounts: FinancialProduct[],
  spend: SpendingProfile,
): RankedFinancialProduct[] {
  const amb = spend.avgMonthlyBalance ?? 0;
  const needLiquidity = spend.needLiquidity ?? true;

  return accounts
    .filter((a) => a.product === 'savings')
    .map((acc) => {
      const minBal = acc.minBalance ?? 0;
      const eligible = minBal <= amb;
      const rate = acc.interestRate ?? 3.5;
      const rateScore = Math.min(1, rate / 7.5);
      const minBalFit = minBal === 0 ? 1 : Math.min(1, amb / Math.max(minBal, 1));
      const digital = acc.digitalScore ?? 0.85;
      const access = acc.accessibilityScore ?? 0.85;

      const score = Math.round(
        100 *
          (0.5 * rateScore +
            0.2 * Math.min(1, minBalFit) +
            0.15 * digital +
            0.15 * (needLiquidity ? access : 0.8)),
      );

      const monthlyInterest = Math.round((amb * (rate / 100)) / 12);

      return {
        product: acc,
        score: eligible ? score : Math.max(10, score - 35),
        eligible,
        blockedBy: eligible
          ? undefined
          : `Requires ₹${minBal.toLocaleString('en-IN')} average monthly balance`,
        estimatedMonthlyValueInr: monthlyInterest,
        reasons: [
          `${rate}% p.a. interest (~₹${monthlyInterest.toLocaleString('en-IN')}/mo on ₹${amb.toLocaleString('en-IN')})`,
          minBal === 0 ? 'Zero minimum balance required' : `Minimum balance: ₹${minBal.toLocaleString('en-IN')}`,
        ],
      };
    })
    .sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.score - a.score);
}

export function rankInvestments(
  investments: FinancialProduct[],
  signals: UserSignals,
): RankedFinancialProduct[] {
  const horizonMonths = (signals.spendingProfile?.horizonYears ?? 5) * 12;
  const userRisk = signals.riskAppetite ?? 'medium';

  return investments
    .filter((i) => i.product === 'investment')
    .map((inv) => {
      const lockIn = inv.lockInMonths ?? 0;
      const eligible = lockIn <= horizonMonths;
      const retScore = Math.min(1, (inv.expectedReturnMid ?? 8) / 14);
      const riskMatch =
        inv.riskLevel === userRisk
          ? 1.0
          : (inv.riskLevel === 'medium' && userRisk !== 'medium') ||
              (userRisk === 'medium' && inv.riskLevel !== 'medium')
            ? 0.65
            : 0.3;
      const tax = inv.taxEfficiencyScore ?? 0.7;
      const liq = inv.liquidityScore ?? 0.8;

      const score = Math.round(
        100 * (0.35 * retScore + 0.25 * riskMatch + 0.2 * tax + 0.2 * liq),
      );

      return {
        product: inv,
        score: eligible ? score : Math.max(15, score - 30),
        eligible,
        blockedBy: eligible
          ? undefined
          : `Lock-in (${lockIn} mo) exceeds your ${Math.round(horizonMonths / 12)}-year horizon`,
        reasons: [
          `Expected ${inv.expectedReturnMid ?? 8}% p.a. band · ${inv.riskLevel ?? 'medium'} risk`,
          lockIn === 0 ? 'No lock-in period (high liquidity)' : `Lock-in: ${lockIn} months`,
        ],
      };
    })
    .sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.score - a.score);
}
