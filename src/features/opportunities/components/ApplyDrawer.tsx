'use client';

import React, { useEffect, useState } from 'react';
import { uploadLocalDocument, useUserSignals } from '../../_shared/shellAdapter';
import type { Opportunity } from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import { Drawer } from '../../_shared/ui/Overlay';
import { Badge, Button, Card } from '../../_shared/ui/Primitives';
import { Magnetic } from '../../../components/Magnetic';
import { submitApplication } from '../services/opportunityStore';

export function ApplyDrawer({
  opportunity,
  open,
  onClose,
  onSubmitted,
}: {
  opportunity: Opportunity;
  open: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const { signals, refresh } = useUserSignals();
  const [step, setStep] = useState<'prefill' | 'documents' | 'review'>('prefill');
  const [fields, setFields] = useState({
    name: '',
    email: '',
    phone: '',
    dob: '',
    college: '',
    degree: '',
    graduationYear: '',
    skills: '',
  });
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep('prefill');
    setFields({
      name: signals.name === 'You' ? '' : signals.name,
      email: signals.email ?? '',
      phone: signals.phone ?? '',
      dob: signals.dob ?? '',
      college: signals.college ?? '',
      degree: signals.degree ?? '',
      graduationYear: signals.graduationYear ?? '',
      skills: signals.skills.join(', '),
    });
    setSelectedDocIds(signals.documents.map((d) => d.id));
  }, [open, signals]);

  const filledCount = Object.values(fields).filter((v) => v.trim().length > 0).length;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const doc = await uploadLocalDocument(file, 'resume');
    await refresh();
    setSelectedDocIds((prev) => [doc.id, ...prev]);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await submitApplication(opportunity, selectedDocIds, note.trim() || undefined);
      onSubmitted();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Apply · ${opportunity.title}`}
      subtitle={`${opportunity.org} · ${filledCount} of 8 fields filled from your profile`}
      footer={
        <div className="flex items-center justify-between gap-3">
          {step !== 'prefill' ? (
            <Button
              variant="secondary"
              onClick={() => setStep(step === 'review' ? 'documents' : 'prefill')}
            >
              Back
            </Button>
          ) : (
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
          )}
          {step === 'prefill' && (
            <Button onClick={() => setStep('documents')}>Next: Documents</Button>
          )}
          {step === 'documents' && (
            <div className="flex items-center gap-2">
              {selectedDocIds.length === 0 && (
                <Button variant="secondary" onClick={() => setStep('review')}>
                  Continue without documents
                </Button>
              )}
              <Button onClick={() => setStep('review')}>Review & Submit</Button>
            </div>
          )}
          {step === 'review' && (
            <Magnetic>
              <Button onClick={handleSubmit} disabled={submitting}>
                <Icon name="send" size="sm" />
                <span>{submitting ? 'Submitting…' : 'Submit application'}</span>
              </Button>
            </Magnetic>
          )}
        </div>
      }
    >
      {step === 'prefill' && (
        <div className="flex flex-col gap-4">
          <p className="font-body text-body-md text-cm-muted">
            Review and edit your details below. Nothing is submitted until your final confirmation.
          </p>
          {(
            [
              ['name', 'Full Name'],
              ['email', 'Email'],
              ['phone', 'Phone'],
              ['dob', 'Date of Birth'],
              ['college', 'School / College'],
              ['degree', 'Class / Degree'],
              ['graduationYear', 'Graduation Year'],
              ['skills', 'Skills'],
            ] as const
          ).map(([key, label]) => {
            const hasValue = fields[key].trim().length > 0;
            return (
              <label key={key} className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-cm-text">{label}</span>
                  {hasValue && <Badge tone="primary">From your profile</Badge>}
                </div>
                <input
                  type="text"
                  value={fields[key]}
                  onChange={(e) => setFields((f) => ({ ...f, [key]: e.target.value }))}
                  className="min-h-[42px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                />
              </label>
            );
          })}
        </div>
      )}

      {step === 'documents' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-headline-sm text-cm-text">Attach Documents</h3>
            <label className="cm-focus-ring cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border hover:border-cm-primary font-label text-label-sm">
              <Icon name="upload_file" size="sm" />
              <span>Upload file</span>
              <input type="file" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>

          {signals.documents.length === 0 ? (
            <Card padding="md" className="bg-cm-surface-2 text-center flex flex-col items-center gap-2">
              <Icon name="folder_open" size="lg" className="text-cm-muted" />
              <p className="font-label text-label-md text-cm-text">No documents yet</p>
              <p className="font-body text-body-md text-cm-muted">
                Add a resume or marksheet to fill this in next time, or continue without documents.
              </p>
            </Card>
          ) : (
            <ul className="flex flex-col gap-2">
              {signals.documents.map((doc) => {
                const checked = selectedDocIds.includes(doc.id);
                return (
                  <li key={doc.id}>
                    <label className="flex items-center gap-3 p-3 rounded-md border border-cm-border bg-cm-surface-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedDocIds((prev) =>
                            checked ? prev.filter((id) => id !== doc.id) : [...prev, doc.id],
                          )
                        }
                        className="w-4 h-4 accent-cm-primary"
                      />
                      <Icon name="description" className="text-cm-primary" />
                      <div className="min-w-0 flex-1">
                        <p className="font-label text-label-md text-cm-text truncate">{doc.name}</p>
                        <p className="font-label text-label-sm text-cm-muted">
                          {doc.kind} · Updated {doc.updatedAt}
                        </p>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {step === 'review' && (
        <div className="flex flex-col gap-4">
          <Card padding="md" className="bg-cm-surface-2 flex flex-col gap-2">
            <p className="font-label text-label-sm text-cm-muted">Applicant</p>
            <p className="font-headline text-headline-sm text-cm-text">
              {fields.name || 'Unnamed Applicant'}
            </p>
            <p className="font-body text-body-md text-cm-muted">
              {fields.email || 'No email provided'} · {selectedDocIds.length} document(s) attached
            </p>
          </Card>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-cm-text">Optional note / statement</span>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a brief note for your application log…"
              className="p-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
            />
          </label>

          <p className="font-label text-label-sm text-cm-muted">
            External portal applications also require completing submission on{' '}
            <a
              href={opportunity.source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-cm-primary"
            >
              {opportunity.source.name}
            </a>
            .
          </p>
        </div>
      )}
    </Drawer>
  );
}
