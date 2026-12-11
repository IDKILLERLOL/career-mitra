'use client';

import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, useRoutes } from 'react-router-dom';
import { initLocale } from '@/features/_shared/i18n';
import { initActiveStage } from '@/features/_shared/shellAdapter';
import { initTheme } from '@/features/_shared/ui/ThemeScope';
import { networkRoutes } from '@/features/network/routes';
import { opportunityRoutes } from '@/features/opportunities/routes';
import { AppShell } from './AppShell';
import { ProvisionalHome } from './ProvisionalHome';

function AppRoutes() {
  return useRoutes([
    { path: '/', element: <Navigate to="/world/opportunities" replace /> },
    { path: '/home', element: <ProvisionalHome section="home" /> },
    { path: '/learn', element: <ProvisionalHome section="learn" /> },
    { path: '/goals', element: <ProvisionalHome section="goals" /> },
    ...opportunityRoutes,
    ...networkRoutes,
    { path: '*', element: <Navigate to="/world/opportunities" replace /> },
  ]);
}

export function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void Promise.all([initTheme(), initLocale(), initActiveStage()]).then(() => {
      setReady(true);
    });
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <BrowserRouter>
      <AppShell>
        <AppRoutes />
      </AppShell>
    </BrowserRouter>
  );
}
