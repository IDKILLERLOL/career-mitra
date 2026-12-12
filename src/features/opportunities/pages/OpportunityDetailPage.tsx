'use client';

import { useEffect, useState } from 'react';
import { Link, useParams } from '../../_shared/router';
import { useUserSignals } from '../../_shared/shellAdapter';
import type {
  CourseOpportunity,
  CourseProgress,
  EventOpportunity,
  Opportunity,
  Scholarship,
} from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ProgressBar,
  SourceCredibilityChip,
} from '../../_shared/ui/Primitives';
import { downloadEventIcs } from '../services/icsExport';
import { computeOpportunityMatch } from '../services/matchEngine';
import {
  fetchOpportunityById,
  getCourseProgressMap,
  getEventInterestIds,
  getSavedIds,
  toggleEventInterest,
  toggleSaveOpportunity,
  updateCourseProgress,
} from '../services/opportunityStore';

export function OpportunityDetailPage() {
  const { id } = useParams();
  const { signals } = useUserSignals();
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [courseMap, setCourseMap] = useState<Record<string, CourseProgress>>({});
  const [eventInterestIds, setEventInterestIds] = useState<string[]>([]);

  useEffect(() => {
    void Promise.all([
      id ? fetchOpportunityById(id) : Promise.resolve(null),
      getSavedIds(),
      getCourseProgressMap(),
      getEventInterestIds(),
    ]).then(([found, saved, courses, evtIds]) => {
      setOpportunity(found);
      setSavedIds(saved);
      setCourseMap(courses);
      setEventInterestIds(evtIds);
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return <div className="p-6 font-body text-cm-muted">Loading opportunity…</div>;
  }

  if (!opportunity) {
    return (
      <EmptyState
        icon="search_off"
        title="Opportunity not found"
        body="This opportunity could not be found in your loaded opportunities."
        action={
          <Link to="/opportunities">
            <Button>Back to Opportunities</Button>
          </Link>
        }
      />
    );
  }

  const match = computeOpportunityMatch(opportunity, signals);
  const isSaved = savedIds.includes(opportunity.id);
  const courseProgress =
    opportunity.category === 'course' ? courseMap[opportunity.id]?.percent ?? 0 : 0;
  const isEventInterested =
    opportunity.category === 'event' && eventInterestIds.includes(opportunity.id);

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/opportunities"
          className="cm-focus-ring inline-flex items-center gap-1.5 font-label text-label-md text-cm-muted hover:text-cm-text"
        >
          <Icon name="arrow_back" size="sm" />
          <span>Back to Opportunities</span>
        </Link>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => void toggleSaveOpportunity(opportunity).then(setSavedIds)}
          >
            <Icon name="bookmark" filled={isSaved} size="sm" />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </Button>
          {opportunity.source.url && (
            <a
              href={opportunity.source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button>
                <span>Open official source</span>
                <Icon name="open_in_new" size="sm" />
              </Button>
            </a>
          )}
        </div>
      </div>

      {/* Main Header Card */}
      <Card className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral" className="capitalize">{opportunity.category}</Badge>
              {opportunity.status === 'pending_verification' && (
                <Badge tone="warning">Pending review</Badge>
              )}
              <SourceCredibilityChip source={opportunity.source} showLink />
            </div>
            <h1 className="font-headline text-headline-lg text-cm-text mt-2">
              {opportunity.title}
            </h1>
            <p className="font-label text-label-md text-cm-muted mt-1">
              {opportunity.org}
              {opportunity.city ? ` · ${opportunity.city}` : opportunity.remote ? ' · Remote / Pan-India' : ''}
              {opportunity.deadline ? ` · Deadline: ${opportunity.deadline}` : ''}
            </p>
          </div>
          <Badge tone={match.eligible ? 'primary' : 'warning'}>{match.score}% match</Badge>
        </div>
        <p className="font-body text-body-lg text-cm-text">{opportunity.summary}</p>
        {opportunity.eligibilitySummary && opportunity.category !== 'scholarship' && (
          <div className="p-3 rounded-sm bg-cm-surface-2 border border-cm-border font-body text-body-md text-cm-text">
            <span className="font-label text-label-sm text-cm-muted mr-2">Eligibility:</span>
            {opportunity.eligibilitySummary}
          </div>
        )}
        {opportunity.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {opportunity.tags.map((tag) => (
              <Badge key={tag} tone="neutral">{tag}</Badge>
            ))}
          </div>
        )}
      </Card>

      {/* Why Matched */}
      <Card className="flex flex-col gap-3">
        <h2 className="font-headline text-headline-md text-cm-text">Why this matched you</h2>
        <ul className="flex flex-col gap-2">
          {match.reasons.map((r, i) => (
            <li key={i} className="flex items-center gap-2 font-body text-body-md text-cm-text">
              <Icon
                name={r.kind === 'eligibility' && !match.eligible ? 'warning' : 'check_circle'}
                size="sm"
                className={r.kind === 'eligibility' && !match.eligible ? 'text-warning' : 'text-success'}
              />
              <span>{r.text}</span>
            </li>
          ))}
        </ul>
      </Card>

      {/* Scholarship Eligibility */}
      {opportunity.category === 'scholarship' && (
        <Card className="flex flex-col gap-3">
          <h2 className="font-headline text-headline-md text-cm-text">Eligibility Checklist</h2>
          <p className="font-label text-label-md text-cm-primary">
            Award: {(opportunity as Scholarship).award}
          </p>
          <ul className="flex flex-col gap-2">
            {(opportunity as Scholarship).eligibilityNotes.map((note, i) => (
              <li key={i} className="flex items-start gap-2 font-body text-body-md text-cm-text">
                <Icon name="task_alt" size="sm" className="text-success mt-0.5" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Job Skill Gaps */}
      {opportunity.category === 'job' && (
        <Card className="flex flex-col gap-3">
          <h2 className="font-headline text-headline-md text-cm-text">Skill Match & Gaps</h2>
          <div className="flex flex-wrap gap-2">
            {match.matchedSkills.map((s) => (
              <Badge key={s} tone="success">
                <Icon name="check" size="sm" />
                <span>{s}</span>
              </Badge>
            ))}
            {match.missingSkills.map((s) => (
              <Badge key={s} tone="warning">
                <Icon name="school" size="sm" />
                <span>Learn: {s}</span>
              </Badge>
            ))}
          </div>
          {match.missingSkills.length > 0 && (
            <Link
              to="/opportunities?type=course"
              className="font-label text-label-md text-cm-primary underline mt-1"
            >
              Find courses to close these skill gaps →
            </Link>
          )}
        </Card>
      )}

      {/* Course Progress & Skill Auto-Fill Flywheel */}
      {opportunity.category === 'course' && (
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-cm-text">Course Progress</h2>
            {(opportunity as CourseOpportunity).auditFree && (
              <Badge tone="success">Free / Audit Free</Badge>
            )}
          </div>
          <ProgressBar value={courseProgress} label="Completion" />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                void updateCourseProgress(
                  opportunity as CourseOpportunity,
                  Math.min(100, courseProgress + 25),
                ).then(setCourseMap)
              }
            >
              +25% progress
            </Button>
            <Button
              size="sm"
              disabled={courseProgress >= 100}
              onClick={() =>
                void updateCourseProgress(opportunity as CourseOpportunity, 100).then(setCourseMap)
              }
            >
              <Icon name="verified" size="sm" />
              <span>
                {courseProgress >= 100
                  ? 'Completed (skills added to profile)'
                  : 'Mark completed (+60 XP & add skills)'}
              </span>
            </Button>
          </div>
        </Card>
      )}

      {/* Event Actions (.ics + Register Interest) */}
      {opportunity.category === 'event' && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-headline-sm text-cm-text">Event Schedule</h2>
            <p className="font-body text-body-md text-cm-muted">
              Starts {new Date((opportunity as EventOpportunity).startsAt).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={isEventInterested ? 'secondary' : 'primary'}
              onClick={() =>
                void toggleEventInterest(opportunity as EventOpportunity).then(setEventInterestIds)
              }
            >
              <Icon name={isEventInterested ? 'event_available' : 'star'} size="sm" />
              <span>{isEventInterested ? 'Registered' : 'Register interest'}</span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => downloadEventIcs(opportunity as EventOpportunity)}
            >
              <Icon name="calendar_add_on" size="sm" />
              <span>Add to Calendar (.ics)</span>
            </Button>
          </div>
        </Card>
      )}

    </div>
  );
}
