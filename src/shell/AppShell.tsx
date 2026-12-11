'use client';

import React, { useEffect, useState } from 'react';
import { Link, useLocation } from '@/features/_shared/router';
import {
  localNotificationStore,
  localXpLedger,
  subscribeWorldEvents,
} from '@/features/_shared/events';
import { useCopy, useLocale } from '@/features/_shared/i18n';
import { LIFE_STAGE_MATRIX } from '@/features/_shared/lifeStage';
import { useLifeStage, useUserSignals } from '@/features/_shared/shellAdapter';
import type { LifeStage, ThemeMode, WorldNotification } from '@/features/_shared/types';
import { Icon } from '@/features/_shared/ui/Icon';
import { ThemeScope, useTheme } from '@/features/_shared/ui/ThemeScope';

const STAGE_OPTIONS: { stage: LifeStage; labelKey: 'stage.child' | 'stage.student' | 'stage.young-pro' | 'stage.adult' }[] = [
  { stage: 'child', labelKey: 'stage.child' },
  { stage: 'student', labelKey: 'stage.student' },
  { stage: 'young-pro', labelKey: 'stage.young-pro' },
  { stage: 'adult', labelKey: 'stage.adult' },
];

const THEME_OPTIONS: { mode: ThemeMode; icon: string; label: string }[] = [
  { mode: 'light', icon: 'light_mode', label: 'Light' },
  { mode: 'dark', icon: 'dark_mode', label: 'Dark' },
  { mode: 'bold', icon: 'contrast', label: 'Bold' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useCopy();
  const { pathname } = useLocation();
  const [stage, setStage] = useLifeStage();
  const { signals } = useUserSignals();
  const [theme, setTheme] = useTheme();
  const [locale, setLocale] = useLocale();
  const [xp, setXp] = useState(0);
  const [notifications, setNotifications] = useState<WorldNotification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [stageToast, setStageToast] = useState<string | null>(null);

  useEffect(() => {
    void localXpLedger.getTotal().then(setXp);
    void localNotificationStore.list().then(setNotifications);
  }, []);

  useEffect(() => {
    return subscribeWorldEvents((e) => {
      if (e.type === 'xp') {
        void localXpLedger.getTotal().then(setXp);
      } else if (e.type === 'notification') {
        void localNotificationStore.list().then(setNotifications);
      } else if (e.type === 'stage:change') {
        const cfg = LIFE_STAGE_MATRIX[e.stage];
        setStageToast(`Stage switched to ${t(cfg.labelKey)} — saved items preserved`);
        setTimeout(() => setStageToast(null), 3200);
      }
    });
  }, [t]);

  const stageConfig = LIFE_STAGE_MATRIX[stage];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems = [
    { to: '/home', icon: 'home', label: t('nav.home'), show: true, prefix: '/home' },
    { to: '/learn', icon: 'school', label: t('nav.learn'), show: true, prefix: '/learn' },
    { to: '/goals', icon: 'flag', label: t('nav.goals'), show: true, prefix: '/goals' },
    {
      to: '/opportunities',
      icon: 'work',
      label: t('nav.opportunities'),
      show: stageConfig.worldAccess,
      prefix: '/opportunities',
    },
    {
      to: '/network',
      icon: 'hub',
      label: t('nav.network'),
      show: stageConfig.worldAccess,
      prefix: '/network',
    },
  ];

  const initials =
    signals.name && signals.name !== 'You'
      ? signals.name
          .split(' ')
          .map((w) => w[0])
          .slice(0, 2)
          .join('')
          .toUpperCase()
      : 'CM';

  return (
    <ThemeScope theme={theme}>
      <div className="min-h-screen flex flex-col md:flex-row bg-cm-bg text-cm-text">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden md:flex w-60 shrink-0 min-h-screen bg-cm-surface border-r border-cm-border flex-col justify-between p-4 sticky top-0 h-screen">
          <div className="flex flex-col gap-6">
            <Link to="/opportunities" className="cm-focus-ring flex items-center gap-2 px-2 py-1 rounded-sm">
              <Icon name="explore" className="text-cm-primary" size="lg" />
              <span className="font-headline text-headline-md text-cm-text">{t('app.name')}</span>
            </Link>

            <div className="px-2">
              <span
                role="status"
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cm-surface-2 border border-cm-border text-cm-text"
              >
                <span className={`w-2 h-2 rounded-full ${stageConfig.dotColorClass}`} aria-hidden="true" />
                <span className="font-label text-label-md">{t(stageConfig.labelKey)}</span>
              </span>
            </div>

            <nav aria-label="Primary navigation">
              <ul className="flex flex-col gap-1">
                {navItems
                  .filter((n) => n.show)
                  .map((item) => {
                    const active = pathname.startsWith(item.prefix);
                    return (
                      <li key={item.to}>
                        <Link
                          to={item.to}
                          aria-current={active ? 'page' : undefined}
                          className={`cm-focus-ring min-h-[48px] px-3 rounded-sm flex items-center gap-3 font-label text-label-lg transition-colors ${
                            active
                              ? 'bg-cm-primary-soft text-cm-on-primary-soft'
                              : 'text-cm-muted hover:bg-cm-surface-2 hover:text-cm-text'
                          }`}
                        >
                          <Icon name={item.icon} filled={active} />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
              </ul>
            </nav>
          </div>

          <Link
            to="/home"
            className="cm-focus-ring min-h-[56px] p-2.5 rounded-md border border-cm-border bg-cm-surface hover:border-cm-primary flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-full bg-cm-primary-soft text-cm-on-primary-soft font-headline text-headline-sm flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="font-label text-label-md text-cm-text truncate">
                {signals.name || 'Your Profile'}
              </p>
              <p className="font-label text-label-sm text-cm-muted tabular-nums">
                {xp.toLocaleString('en-IN')} XP
              </p>
            </div>
          </Link>
        </aside>

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
          {/* Provisional Shell Header: Life Stage Switcher + Theme + Language + Notifications */}
          <header className="bg-cm-surface border-b border-cm-border px-4 md:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 md:hidden">
              <Icon name="explore" className="text-cm-primary" />
              <span className="font-headline text-headline-sm text-cm-text">{t('app.name')}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Life stage switcher">
              <span className="font-label text-label-sm text-cm-muted mr-1 hidden sm:inline">
                Stage:
              </span>
              {STAGE_OPTIONS.map((opt) => {
                const active = opt.stage === stage;
                return (
                  <button
                    key={opt.stage}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStage(opt.stage)}
                    className={`cm-focus-ring min-h-[36px] px-3 rounded-full font-label text-label-sm border transition-colors ${
                      active
                        ? 'bg-cm-primary text-cm-on-primary border-cm-primary'
                        : 'bg-cm-surface-2 text-cm-text border-cm-border hover:border-cm-primary'
                    }`}
                  >
                    {t(opt.labelKey)}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <div className="inline-flex rounded-sm border border-cm-border bg-cm-surface-2 p-0.5">
                {THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.mode}
                    type="button"
                    aria-label={`${opt.label} theme`}
                    aria-pressed={theme === opt.mode}
                    onClick={() => setTheme(opt.mode)}
                    className={`cm-focus-ring min-h-[34px] px-2.5 rounded-sm font-label text-label-sm inline-flex items-center gap-1 ${
                      theme === opt.mode
                        ? 'bg-cm-surface text-cm-text shadow-sm'
                        : 'text-cm-muted hover:text-cm-text'
                    }`}
                  >
                    <Icon name={opt.icon} size="sm" />
                    <span className="hidden lg:inline">{opt.label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-label="Toggle language"
                onClick={() => setLocale(locale === 'en' ? 'hi' : 'en')}
                className="cm-focus-ring min-h-[36px] px-3 rounded-sm border border-cm-border bg-cm-surface hover:border-cm-primary font-label text-label-sm"
              >
                {locale === 'en' ? 'EN / हिं' : 'हिं / EN'}
              </button>

              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    if (unreadCount > 0) {
                      void localNotificationStore.markAllRead().then(() => {
                        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                      });
                    }
                  }}
                  className="cm-focus-ring min-h-[36px] min-w-[36px] rounded-sm border border-cm-border bg-cm-surface hover:border-cm-primary flex items-center justify-center relative"
                >
                  <Icon name="notifications" size="sm" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-danger text-on-danger text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-cm-surface border border-cm-border rounded-md shadow-lg p-3 z-40">
                    <div className="flex items-center justify-between pb-2 border-b border-cm-border">
                      <span className="font-headline text-headline-sm">Notifications</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-cm-muted hover:text-cm-text text-label-sm"
                      >
                        {t('common.close')}
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-body-md text-cm-muted text-center">
                        No reminders yet. Save an opportunity or connect with people to see updates here.
                      </p>
                    ) : (
                      <ul className="divide-y divide-cm-border max-h-72 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id} className="py-2.5">
                            <p className="font-label text-label-md text-cm-text">{n.title}</p>
                            <p className="font-body text-body-md text-cm-muted">{n.body}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          </header>

          {stageToast && (
            <div
              role="status"
              className="mx-4 md:mx-8 mt-4 px-4 py-2.5 rounded-md bg-cm-primary-soft text-cm-on-primary-soft border border-cm-primary/20 font-label text-label-md flex items-center gap-2"
            >
              <Icon name="swap_horiz" size="sm" />
              <span>{stageToast}</span>
            </div>
          )}

          <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 py-6">{children}</main>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 bg-cm-surface border-t border-cm-border flex items-center justify-around py-1.5 z-30"
        >
          {navItems
            .filter((n) => n.show)
            .map((item) => {
              const active = pathname.startsWith(item.prefix);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`cm-focus-ring min-h-[48px] px-3 flex flex-col items-center justify-center gap-0.5 rounded-sm ${
                    active ? 'text-cm-primary' : 'text-cm-muted'
                  }`}
                >
                  <Icon name={item.icon} filled={active} size="md" />
                  <span className="font-label text-label-sm">{item.label}</span>
                </Link>
              );
            })}
        </nav>
      </div>
    </ThemeScope>
  );
}
