'use client';

import { Link, useLocation } from '../router';
import { useCopy } from '../i18n';
import { Button, Card } from './Primitives';
import { Icon } from './Icon';

export function WorldTabs() {
  const t = useCopy();
  const { pathname } = useLocation();
  const isPeople =
    pathname.startsWith('/world/people') ||
    pathname.startsWith('/world/board') ||
    pathname.startsWith('/world/network-opportunities') ||
    pathname.startsWith('/world/smart') ||
    pathname.startsWith('/world/paths') ||
    pathname.startsWith('/world/map') ||
    pathname.startsWith('/world/privacy');

  return (
    <div
      role="tablist"
      aria-label="World sections"
      className="grid grid-cols-2 p-1 rounded-full bg-cm-surface-2 border border-cm-border w-full sm:w-72"
    >
      <Link
        to="/world/opportunities"
        role="tab"
        aria-selected={!isPeople}
        className={`cm-focus-ring min-h-[42px] rounded-full font-label text-label-md flex items-center justify-center transition-colors ${
          !isPeople
            ? 'bg-cm-surface text-cm-text border border-cm-border shadow-sm'
            : 'text-cm-muted hover:text-cm-text'
        }`}
      >
        {t('world.tab.opportunities')}
      </Link>
      <Link
        to="/world/people"
        role="tab"
        aria-selected={isPeople}
        className={`cm-focus-ring min-h-[42px] rounded-full font-label text-label-md flex items-center justify-center transition-colors ${
          isPeople
            ? 'bg-cm-surface text-cm-text border border-cm-border shadow-sm'
            : 'text-cm-muted hover:text-cm-text'
        }`}
      >
        {t('world.tab.people')}
      </Link>
    </div>
  );
}

export function StageGate() {
  const t = useCopy();
  return (
    <div className="max-w-xl mx-auto py-12 px-4">
      <Card className="text-center flex flex-col items-center gap-4 py-10">
        <div className="w-14 h-14 rounded-full bg-stage-child/15 text-stage-child flex items-center justify-center">
          <Icon name="explore" size="lg" filled />
        </div>
        <h2 className="font-headline text-headline-lg text-cm-text">{t('stageGate.title')}</h2>
        <p className="font-body text-body-lg text-cm-muted max-w-md">{t('stageGate.body')}</p>
        <Link to="/home">
          <Button size="lg" className="mt-2">
            <Icon name="home" size="sm" />
            <span>{t('stageGate.cta')}</span>
          </Button>
        </Link>
      </Card>
    </div>
  );
}
