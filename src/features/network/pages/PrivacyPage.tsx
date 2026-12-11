'use client';

import { useEffect, useState } from 'react';
import { useCopy } from '../../_shared/i18n';
import { localPersistence } from '../../_shared/storage';
import type { PrivacySettings } from '../../_shared/types';
import { Card } from '../../_shared/ui/Primitives';
import { WorldTabs } from '../../_shared/ui/WorldTabs';
import { NetworkSubnav } from '../components/NetworkSubnav';
import { getPrivacySettings, savePrivacySettings } from '../services/networkStore';

export function PrivacyPage() {
  const t = useCopy();
  const [settings, setSettings] = useState<PrivacySettings>({
    scopes: { activity: true, posts: true, skills: true },
    communityDiscoverable: false,
  });
  const [storedKeys, setStoredKeys] = useState<string[]>([]);

  useEffect(() => {
    void getPrivacySettings().then(setSettings);
    void localPersistence.keys('network:').then(setStoredKeys);
  }, []);

  const update = async (next: PrivacySettings) => {
    setSettings(next);
    await savePrivacySettings(next);
    setStoredKeys(await localPersistence.keys('network:'));
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h1 className="font-headline text-headline-lg text-cm-text">{t('net.sub.privacy')}</h1>
        <p className="font-body text-body-md text-cm-muted">
          Control what signals are read, whether you appear in Career Mitra Community, and inspect what is stored locally.
        </p>
      </div>

      <WorldTabs />
      <NetworkSubnav />

      <Card className="flex flex-col gap-4">
        <h2 className="font-headline text-headline-md text-cm-text">OAuth Signal Scopes</h2>
        {(
          [
            ['activity', 'Read public activity & interests'],
            ['posts', 'Read public posts for topic matching'],
            ['skills', 'Sync public skills to your profile'],
          ] as const
        ).map(([key, label]) => (
          <label
            key={key}
            className="flex items-center justify-between gap-4 p-3 rounded-md bg-cm-surface-2 border border-cm-border cursor-pointer"
          >
            <span className="font-label text-label-md text-cm-text">{label}</span>
            <input
              type="checkbox"
              checked={settings.scopes[key]}
              onChange={(e) =>
                void update({
                  ...settings,
                  scopes: { ...settings.scopes, [key]: e.target.checked },
                })
              }
              className="w-5 h-5 accent-cm-primary"
            />
          </label>
        ))}

        <label className="flex items-center justify-between gap-4 p-3 rounded-md bg-cm-surface-2 border border-cm-border cursor-pointer">
          <div>
            <span className="font-label text-label-md text-cm-text block">
              Discoverable in Career Mitra Community
            </span>
            <span className="font-body text-body-md text-cm-muted">
              Opt-in only. Off by default.
            </span>
          </div>
          <input
            type="checkbox"
            checked={settings.communityDiscoverable}
            onChange={(e) =>
              void update({ ...settings, communityDiscoverable: e.target.checked })
            }
            className="w-5 h-5 accent-cm-primary"
          />
        </label>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="font-headline text-headline-md text-cm-text">
          Privacy Assurance & Local Storage Audit
        </h2>
        <p className="font-body text-body-md text-cm-muted">
          Your contact list is never imported or shared. The 3D Connection Graph runs strictly in-memory on your device.
        </p>
        <div>
          <p className="font-label text-label-sm text-cm-muted mb-1.5">
            Actual keys currently stored in localStorage:
          </p>
          {storedKeys.length === 0 ? (
            <p className="font-mono text-label-sm text-cm-muted">No network keys stored yet.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {storedKeys.map((k) => (
                <li
                  key={k}
                  className="px-2.5 py-1 rounded-sm bg-cm-surface-2 border border-cm-border font-mono text-label-sm text-cm-text"
                >
                  {k}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}
