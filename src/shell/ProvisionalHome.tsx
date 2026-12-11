'use client';

import React, { useState } from 'react';
import { Link } from '@/features/_shared/router';
import { saveUserProfileOverrides, useUserSignals } from '@/features/_shared/shellAdapter';
import { Button, Card } from '@/features/_shared/ui/Primitives';
import { Icon } from '@/features/_shared/ui/Icon';

export function ProvisionalHome({ section }: { section: 'home' | 'learn' | 'goals' }) {
  const { signals, refresh } = useUserSignals();
  const [name, setName] = useState(signals.name === 'You' ? '' : signals.name);
  const [city, setCity] = useState(signals.city ?? '');
  const [skillInput, setSkillInput] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSkills = skillInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await saveUserProfileOverrides({
      name: name.trim() || 'You',
      city: city.trim() || undefined,
      skills: parsedSkills.length > 0 ? Array.from(new Set([...signals.skills, ...parsedSkills])) : signals.skills,
    });
    setSkillInput('');
    await refresh();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-cm-text capitalize">
            {section} · {signals.name}
          </h1>
          <p className="font-body text-body-md text-cm-muted">
            Provisional preview shell — Home, Learn, and Goals pages are owned by teammates.
          </p>
        </div>
        {signals.stage !== 'child' && (
          <div className="flex flex-wrap gap-2">
            <Link to="/opportunities">
              <Button>
                <Icon name="work" size="sm" />
                <span>Opportunities</span>
              </Button>
            </Link>
            <Link to="/network">
              <Button variant="secondary">
                <Icon name="hub" size="sm" />
                <span>Networking</span>
              </Button>
            </Link>
          </div>
        )}
      </div>

      <Card className="flex flex-col gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-cm-text">Your Real Profile Signals</h2>
          <p className="font-body text-body-md text-cm-muted">
            Add your real name, city, and skills below to personalize live matching across Opportunities and Networking.
          </p>
        </div>
        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="min-h-[44px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
          />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Your city (e.g., Bengaluru)"
            className="min-h-[44px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
          />
          <input
            type="text"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            placeholder="Add skills (comma-separated)"
            className="min-h-[44px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
          />
          <div className="sm:col-span-3 flex items-center gap-3">
            <Button type="submit" size="md">Save profile signals</Button>
            {savedNotice && <span className="font-label text-label-sm text-success">Saved locally</span>}
          </div>
        </form>
        {signals.skills.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-cm-border">
            {signals.skills.map((s) => (
              <span
                key={s}
                className="px-3 py-1 rounded-full bg-cm-surface-2 border border-cm-border font-label text-label-sm text-cm-text"
              >
                {s}
              </span>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
