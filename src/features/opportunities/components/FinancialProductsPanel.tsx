'use client';

import { useEffect, useMemo, useState } from 'react';
import { saveSpendProfileOverride, useUserSignals } from '../../_shared/shellAdapter';
import type { FinancialProduct, SpendingProfile } from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Segmented,
  SourceCredibilityChip,
} from '../../_shared/ui/Primitives';
import {
  rankCreditCards,
  rankInvestments,
  rankSavingsAccounts,
} from '../services/financialRanker';
import {
  discoverLiveFinancialProducts,
  getDiscoveredOpportunities,
} from '../services/opportunityStore';

type ProductTab = 'credit-card' | 'savings' | 'investment';

export function FinancialProductsPanel() {
  const { signals, refresh } = useUserSignals();
  const [tab, setTab] = useState<ProductTab>('credit-card');
  const [products, setProducts] = useState<FinancialProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [query, setQuery] = useState('');

  const [spend, setSpend] = useState<SpendingProfile>(
    () =>
      signals.spendingProfile ?? {
        monthlyByCategory: {
          groceries: 8000,
          travel: 5000,
          dining: 4000,
          utilities: 4000,
          shopping: 6000,
        },
        annualFeeTolerance: 1500,
        avgMonthlyBalance: 100000,
        needLiquidity: true,
        horizonYears: 5,
        monthlyCapacity: 20000,
      },
  );

  useEffect(() => {
    if (signals.spendingProfile) {
      setSpend(signals.spendingProfile);
    }
  }, [signals.spendingProfile]);

  useEffect(() => {
    void getDiscoveredOpportunities().then((all) => {
      setProducts(all.filter((o): o is FinancialProduct => o.category === 'financial'));
    });
  }, []);

  const handleSpendChange = (cat: keyof SpendingProfile['monthlyByCategory'], value: number) => {
    const next: SpendingProfile = {
      ...spend,
      monthlyByCategory: { ...spend.monthlyByCategory, [cat]: value },
    };
    setSpend(next);
    void saveSpendProfileOverride(signals.stage, next).then(() => refresh());
  };

  const handleFetchLive = async () => {
    setLoading(true);
    setError(null);
    const res = await discoverLiveFinancialProducts({ product: tab, query });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const all = await getDiscoveredOpportunities();
    setProducts(all.filter((o): o is FinancialProduct => o.category === 'financial'));
  };

  const ranked = useMemo(() => {
    if (tab === 'credit-card') return rankCreditCards(products, spend);
    if (tab === 'savings') return rankSavingsAccounts(products, spend);
    return rankInvestments(products, { ...signals, spendingProfile: spend });
  }, [tab, products, spend, signals]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Segmented
          ariaLabel="Financial product category"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'credit-card', label: 'Credit Cards' },
            { value: 'savings', label: 'Savings Accounts' },
            { value: 'investment', label: 'Investments' },
          ]}
        />

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search live ${tab.replace('-', ' ')}s…`}
            className="min-h-[42px] px-3 rounded-sm bg-cm-surface border border-cm-border text-cm-text font-body text-body-md flex-1 sm:w-64"
          />
          <Button onClick={handleFetchLive} disabled={loading}>
            <Icon name="travel_explore" size="sm" />
            <span>{loading ? 'Searching…' : 'Fetch live'}</span>
          </Button>
        </div>
      </div>

      {/* Interactive Spend / Profile Sliders */}
      <Card padding="md" className="bg-cm-surface-2/60">
        {tab === 'credit-card' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-sm text-cm-text">
                Monthly Spend Profile (re-ranks cards live)
              </h3>
              <span className="font-mono text-mono-md text-cm-primary tabular-nums">
                Total: ₹
                {Object.values(spend.monthlyByCategory)
                  .reduce((a, b) => a + b, 0)
                  .toLocaleString('en-IN')}
                /mo
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {(
                [
                  ['groceries', 'Groceries'],
                  ['travel', 'Travel'],
                  ['dining', 'Dining'],
                  ['utilities', 'Utilities'],
                  ['shopping', 'Online Shopping'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex flex-col gap-1">
                  <div className="flex justify-between font-label text-label-sm">
                    <span className="text-cm-muted">{label}</span>
                    <span className="text-cm-text tabular-nums">
                      ₹{spend.monthlyByCategory[key].toLocaleString('en-IN')}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40000}
                    step={500}
                    value={spend.monthlyByCategory[key]}
                    onChange={(e) => handleSpendChange(key, Number(e.target.value))}
                    className="accent-cm-primary cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {tab === 'savings' && (
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex flex-col gap-1 flex-1 min-w-[220px]">
              <div className="flex justify-between font-label text-label-sm">
                <span className="text-cm-muted">Average Monthly Balance</span>
                <span className="text-cm-text tabular-nums">
                  ₹{(spend.avgMonthlyBalance ?? 0).toLocaleString('en-IN')}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1000000}
                step={10000}
                value={spend.avgMonthlyBalance ?? 50000}
                onChange={(e) => {
                  const next = { ...spend, avgMonthlyBalance: Number(e.target.value) };
                  setSpend(next);
                  void saveSpendProfileOverride(signals.stage, next);
                }}
                className="accent-cm-primary"
              />
            </label>
          </div>
        )}

        {tab === 'investment' && (
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex flex-col gap-1 flex-1 min-w-[220px]">
              <div className="flex justify-between font-label text-label-sm">
                <span className="text-cm-muted">Investment Horizon</span>
                <span className="text-cm-text tabular-nums">{spend.horizonYears ?? 5} years</span>
              </div>
              <input
                type="range"
                min={1}
                max={15}
                step={1}
                value={spend.horizonYears ?? 5}
                onChange={(e) => {
                  const next = { ...spend, horizonYears: Number(e.target.value) };
                  setSpend(next);
                  void saveSpendProfileOverride(signals.stage, next);
                }}
                className="accent-cm-primary"
              />
            </label>
          </div>
        )}
      </Card>

      {error && (
        <Card padding="md" className="border-warning/50 bg-warning/10 flex flex-col gap-2">
          <div className="flex items-center gap-2 font-headline text-headline-sm text-cm-text">
            <Icon name="key" className="text-warning" />
            <span>
              {error.code === 'MISSING_GEMINI_KEY'
                ? 'Live Search Requires GEMINI_API_KEY'
                : 'Live Search Notice'}
            </span>
          </div>
          <p className="font-body text-body-md text-cm-muted">{error.message}</p>
        </Card>
      )}

      {ranked.length === 0 ? (
        <EmptyState
          icon="account_balance"
          title={`No live ${tab.replace('-', ' ')} products loaded yet`}
          body="Fetch live Indian products via Google Search Grounding to compute personalized rankings on your spend & goals."
          action={
            <Button onClick={handleFetchLive} disabled={loading}>
              <Icon name="travel_explore" size="sm" />
              <span>{loading ? 'Searching…' : `Fetch live ${tab.replace('-', ' ')}s`}</span>
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {ranked.map((item, idx) => (
            <Card key={item.product.id} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={idx === 0 && item.eligible ? 'success' : 'neutral'}>
                      #{idx + 1} Ranked
                    </Badge>
                    <SourceCredibilityChip source={item.product.source} showLink />
                  </div>
                  <h3 className="font-headline text-headline-md text-cm-text mt-1.5">
                    {item.product.title}
                  </h3>
                  <p className="font-label text-label-md text-cm-muted">{item.product.issuer}</p>
                </div>
                <div className="text-right shrink-0">
                  <Badge tone={item.eligible ? 'primary' : 'warning'}>{item.score} / 100</Badge>
                  {item.estimatedMonthlyValueInr !== undefined && (
                    <p className="font-mono text-mono-md text-success tabular-nums mt-1">
                      ≈₹{item.estimatedMonthlyValueInr.toLocaleString('en-IN')}/mo
                    </p>
                  )}
                </div>
              </div>

              <p className="font-body text-body-md text-cm-muted">{item.product.summary}</p>

              <ul className="flex flex-wrap gap-2">
                {item.reasons.map((r, i) => (
                  <li
                    key={i}
                    className="px-2.5 py-1 rounded-sm bg-cm-surface-2 border border-cm-border font-label text-label-sm text-cm-text"
                  >
                    {r}
                  </li>
                ))}
              </ul>

              {Object.keys(item.product.facts).length > 0 && (
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-cm-border">
                  {Object.entries(item.product.facts).map(([k, v]) => (
                    <div key={k}>
                      <dt className="font-label text-label-sm text-cm-muted">{k}</dt>
                      <dd className="font-mono text-label-md text-cm-text tabular-nums">{String(v)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </Card>
          ))}

          <p className="font-label text-label-sm text-cm-muted">
            Disclaimer: Estimates are computed from your inputs and live-fetched product summaries. Verify terms on the issuer site. Not financial advice.
          </p>
        </div>
      )}
    </div>
  );
}
