'use client';

import { useState } from 'react';
import { getSourceTierMeta } from '../../_shared/credibility';
import { useCopy } from '../../_shared/i18n';
import type { Person } from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import { Drawer } from '../../_shared/ui/Overlay';
import { Badge, Button, Card } from '../../_shared/ui/Primitives';
import type { PersonMatchResult } from '../engines/intentEngine';
import { recordSentMessage } from '../services/networkStore';

export function PersonCard({
  person,
  match,
  connected,
  pinned,
  onConnect,
  onPin,
  onBlock,
  onReport,
}: {
  person: Person;
  match: PersonMatchResult;
  connected: boolean;
  pinned: boolean;
  onConnect: (p: Person) => void;
  onPin: (id: string) => void;
  onBlock?: (p: Person) => void;
  onReport?: (p: Person, payload: { reason: string; details: string }) => Promise<void> | void;
}) {
  const t = useCopy();
  const [reachOpen, setReachOpen] = useState(false);
  const [messageBody, setMessageBody] = useState(
    `Hi ${person.name.split(' ')[0]}, I came across your profile on Career Mitra and would love to connect around ${person.skills[0] ?? person.domain}.`,
  );
  const [sentConfirm, setSentConfirm] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Spam');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [reporting, setReporting] = useState(false);

  const primaryPlatform = person.platforms[0];
  const tierMeta = primaryPlatform ? getSourceTierMeta(primaryPlatform.tier) : null;

  const handleSendInApp = async () => {
    await recordSentMessage({
      toPersonId: person.id,
      toName: person.name,
      channel: 'in-app',
      body: messageBody,
    });
    setSentConfirm(true);
    setTimeout(() => {
      setSentConfirm(false);
      setReachOpen(false);
    }, 1200);
  };

  const handleReportSubmit = async () => {
    if (!onReport) return;
    setReporting(true);
    try {
      await onReport(person, { reason: reportReason, details: reportDetails.trim() });
      setReportSent(true);
      setTimeout(() => {
        setReportSent(false);
        setSafetyOpen(false);
        setReportDetails('');
      }, 1200);
    } finally {
      setReporting(false);
    }
  };

  return (
    <>
      <Card className="flex flex-col gap-3.5 justify-between">
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {primaryPlatform && tierMeta && (
                  <span className="inline-flex items-center gap-1 font-label text-label-sm text-cm-muted">
                    <span className={`w-2 h-2 rounded-full ${tierMeta.dotClass}`} aria-hidden="true" />
                    <span className="capitalize">{primaryPlatform.platform}</span>
                    <span>· {tierMeta.label}</span>
                  </span>
                )}
              </div>
              <h3 className="font-headline text-headline-md text-cm-text mt-1">{person.name}</h3>
              <p className="font-body text-body-md text-cm-muted">
                {person.role}
                {person.company ? ` @ ${person.company}` : ''} · {person.city}
              </p>
            </div>
            <Badge tone="primary" className="shrink-0">
              {match.score}% match
            </Badge>
          </div>

          {match.reasons[0] && (
            <div className="p-3 rounded-md bg-cm-surface-2 border border-cm-border">
              <p className="font-label text-label-sm text-cm-primary">Why you matched</p>
              <p className="font-body text-body-md text-cm-text mt-0.5">{match.reasons[0].text}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {person.skills.slice(0, 5).map((skill) => (
              <span
                key={skill}
                className="px-2.5 py-0.5 rounded-full bg-cm-surface-2 border border-cm-border font-label text-label-sm text-cm-text"
              >
                {skill}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {person.openness.map((o) => (
              <Badge key={o} tone="success" className="capitalize">
                {o.replace('-', ' ')}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-cm-border">
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => setReachOpen(true)}>
              <Icon name="chat" size="sm" />
              <span>{t('net.message')}</span>
            </Button>
            <Button
              size="sm"
              variant={connected ? 'secondary' : 'ghost'}
              onClick={() => onConnect(person)}
            >
              <Icon name={connected ? 'how_to_reg' : 'person_add'} size="sm" />
              <span>{connected ? t('net.connected') : t('net.connect')}</span>
            </Button>
          </div>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              aria-label={pinned ? 'Unpin person' : 'Pin person'}
              onClick={() => onPin(person.id)}
            >
              <Icon name="push_pin" filled={pinned} size="sm" />
            </Button>
            {onReport && (
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Report ${person.name}`}
                onClick={() => setSafetyOpen(true)}
              >
                <Icon name="flag" size="sm" />
              </Button>
            )}
            {onBlock && (
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Block ${person.name}`}
                onClick={() => onBlock(person)}
              >
                <Icon name="block" size="sm" />
              </Button>
            )}
            {primaryPlatform?.url && (
              <a
                href={primaryPlatform.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${person.name} profile`}
                className="cm-focus-ring min-h-[38px] min-w-[38px] rounded-sm flex items-center justify-center text-cm-muted hover:text-cm-primary"
              >
                <Icon name="open_in_new" size="sm" />
              </a>
            )}
          </div>
        </div>
      </Card>

      <Drawer
        open={reachOpen}
        onClose={() => setReachOpen(false)}
        title={`Reach out to ${person.name}`}
        subtitle={person.headline}
      >
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-cm-text">Draft message</span>
            <textarea
              rows={4}
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              className="p-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
            />
          </label>

          <div className="flex flex-col gap-2">
            <Button onClick={() => void handleSendInApp()}>
              <Icon name="send" size="sm" />
              <span>{sentConfirm ? 'Note saved!' : 'Save & Log Outreach'}</span>
            </Button>

            {person.linkedinUrl && (
              <a
                href={person.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full"
              >
                <Button variant="secondary" className="w-full">
                  <Icon name="open_in_new" size="sm" />
                  <span>Open LinkedIn Profile</span>
                </Button>
              </a>
            )}

            {person.email && (
              <a
                href={`mailto:${person.email}?subject=${encodeURIComponent('Connecting via Career Mitra')}&body=${encodeURIComponent(messageBody)}`}
                className="w-full"
              >
                <Button variant="secondary" className="w-full">
                  <Icon name="mail" size="sm" />
                  <span>Open in Email ({person.email})</span>
                </Button>
              </a>
            )}
          </div>
        </div>
      </Drawer>

      <Drawer
        open={safetyOpen}
        onClose={() => setSafetyOpen(false)}
        title={`Report ${person.name}`}
        subtitle="Reports are private and reviewed by admins."
      >
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-cm-text">Reason</span>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="min-h-[44px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-label text-label-md"
            >
              <option value="Spam">Spam</option>
              <option value="Harassment">Harassment</option>
              <option value="Fake profile">Fake profile</option>
              <option value="Inappropriate content">Inappropriate content</option>
              <option value="Other">Other</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-cm-text">What happened?</span>
            <textarea
              rows={4}
              maxLength={2000}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Share any details that will help an admin assess this report."
              className="p-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
            />
          </label>

          <Button onClick={() => void handleReportSubmit()} disabled={reporting}>
            <Icon name="flag" size="sm" />
            <span>{reportSent ? 'Report submitted' : reporting ? 'Submitting…' : 'Submit report'}</span>
          </Button>

          {onBlock && (
            <Button
              variant="secondary"
              onClick={() => {
                onBlock(person);
                setSafetyOpen(false);
              }}
            >
              <Icon name="block" size="sm" />
              <span>Block {person.name}</span>
            </Button>
          )}
        </div>
      </Drawer>
    </>
  );
}
