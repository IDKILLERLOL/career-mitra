'use client';

import { useCopy } from '../i18n';
import { Link } from '../router';
import { Icon } from './Icon';
import { Button, Card } from './Primitives';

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
