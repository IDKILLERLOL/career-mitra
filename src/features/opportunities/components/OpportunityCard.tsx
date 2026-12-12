'use client';

import { useCopy } from '../../_shared/i18n';
import { daysUntil } from '../../_shared/notifications';
import { Link } from '../../_shared/router';
import type { MatchResult, Opportunity } from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import { Badge, Button, Card, SourceCredibilityChip } from '../../_shared/ui/Primitives';
import { Magnetic } from '../../../components/Magnetic';

const CATEGORY_BADGES: Record<string, string> = {
  scholarship: 'Scholarship',
  job: 'Internship / Job',
  course: 'Course',
  event: 'Event',
  financial: 'Financial',
};

export function OpportunityCard({
  opportunity,
  match,
  saved,
  pinned,
  onToggleSave,
  onTogglePin,
}: {
  opportunity: Opportunity;
  match: MatchResult;
  saved: boolean;
  pinned: boolean;
  onToggleSave: (opp: Opportunity) => void;
  onTogglePin: (oppId: string) => void;
}) {
  const t = useCopy();
  const days = opportunity.deadline ? daysUntil(opportunity.deadline) : null;
  const awardOrStipend =
    opportunity.category === 'scholarship'
      ? opportunity.award
      : opportunity.stipend;

  return (
    <Card className="flex flex-col gap-4 transition-colors hover:border-cm-primary/50">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{CATEGORY_BADGES[opportunity.category] ?? opportunity.category}</Badge>
            {opportunity.status === 'pending_verification' && (
              <Badge tone="warning">Pending review</Badge>
            )}
            <SourceCredibilityChip source={opportunity.source} showLink />
          </div>
          <h2 className="font-headline text-headline-md text-cm-text mt-1.5">
            <Link
              to={`/opportunities/${opportunity.id}`}
              className="cm-focus-ring hover:text-cm-primary transition-colors"
            >
              {opportunity.title}
            </Link>
          </h2>
          <p className="font-label text-label-md text-cm-muted mt-0.5">
            {opportunity.org}
            {opportunity.city ? ` · ${opportunity.city}` : opportunity.remote ? ' · Remote / Pan-India' : ''}
            {awardOrStipend ? ` · ${awardOrStipend}` : ''}
          </p>
        </div>

        <Badge tone={match.eligible ? 'primary' : 'warning'} className="shrink-0">
          <span>{match.score}% match</span>
        </Badge>
      </div>

      <p className="font-body text-body-lg text-cm-muted">{opportunity.summary}</p>

      {opportunity.eligibilitySummary && (
        <p className="font-body text-body-md text-cm-text bg-cm-surface-2 px-3 py-2 rounded-sm border border-cm-border">
          <span className="font-label text-label-sm text-cm-muted mr-1.5">Eligibility:</span>
          {opportunity.eligibilitySummary}
        </p>
      )}

      {/* Explainable reasons */}
      <div className="flex flex-wrap gap-2">
        {match.reasons.slice(0, 2).map((r, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-cm-surface-2 border border-cm-border font-label text-label-sm text-cm-text"
          >
            <Icon
              name={r.kind === 'eligibility' && !match.eligible ? 'warning' : 'check_circle'}
              size="sm"
              className={r.kind === 'eligibility' && !match.eligible ? 'text-warning' : 'text-success'}
            />
            <span>{r.text}</span>
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-cm-border">
        <div className="flex items-center gap-2 font-label text-label-md text-cm-text">
          {days !== null ? (
            <span className={days <= 7 ? 'text-warning font-semibold' : ''}>
              Closes {opportunity.deadline} · {days >= 0 ? `${days}d left` : 'Closed'}
            </span>
          ) : (
            <span className="text-cm-muted capitalize">{opportunity.category}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            aria-label={pinned ? t('opp.pinned') : t('opp.pin')}
            onClick={() => onTogglePin(opportunity.id)}
          >
            <Icon name="push_pin" filled={pinned} size="sm" />
            <span className="hidden sm:inline">{pinned ? t('opp.pinned') : t('opp.pin')}</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            aria-label={saved ? t('opp.saved') : t('opp.save')}
            onClick={() => onToggleSave(opportunity)}
          >
            <Icon name="bookmark" filled={saved} size="sm" />
            <span>{saved ? t('opp.saved') : t('opp.save')}</span>
          </Button>
          <Magnetic>
            <Link to={`/opportunities/${opportunity.id}`}>
              <Button size="sm">
                {opportunity.category === 'scholarship' ? t('opp.viewEligibility') : t('opp.viewDetails')}
              </Button>
            </Link>
          </Magnetic>
        </div>
      </div>
    </Card>
  );
}
