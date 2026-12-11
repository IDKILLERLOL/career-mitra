'use client';

import { useCopy } from '../../_shared/i18n';
import { Link, useLocation } from '../../_shared/router';
import { Icon } from '../../_shared/ui/Icon';

export function NetworkSubnav() {
  const t = useCopy();
  const { pathname } = useLocation();

  const items = [
    { to: '/world/people', label: t('net.sub.discover'), icon: 'person_search' },
    { to: '/world/board', label: t('net.sub.board'), icon: 'dashboard' },
    { to: '/world/network-opportunities', label: t('net.sub.networkOpps'), icon: 'work' },
    { to: '/world/smart', label: t('net.sub.smart'), icon: 'hub' },
    { to: '/world/map', label: t('net.sub.graph'), icon: '3d_rotation' },
    { to: '/world/privacy', label: t('net.sub.privacy'), icon: 'shield' },
  ];

  return (
    <nav aria-label="Network sections" className="flex flex-wrap items-center gap-2">
      {items.map((item) => {
        const active = pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? 'page' : undefined}
            className={`cm-focus-ring min-h-[40px] px-3.5 rounded-sm border font-label text-label-md inline-flex items-center gap-1.5 transition-colors ${
              active
                ? 'bg-cm-primary text-cm-on-primary border-cm-primary'
                : 'bg-cm-surface text-cm-text border-cm-border hover:border-cm-primary hover:bg-cm-surface-2'
            }`}
          >
            <Icon name={item.icon} size="sm" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
