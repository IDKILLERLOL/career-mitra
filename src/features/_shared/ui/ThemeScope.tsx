'use client';

import React, { useEffect, useState } from 'react';
import { localPersistence, STORAGE_KEYS } from '../storage';
import type { ThemeMode } from '../types';

let currentTheme: ThemeMode = 'light';
const listeners = new Set<(t: ThemeMode) => void>();

export function getTheme(): ThemeMode {
  return currentTheme;
}

export async function initTheme(): Promise<ThemeMode> {
  const saved = await localPersistence.get<ThemeMode>(STORAGE_KEYS.userTheme);
  if (saved === 'light' || saved === 'dark' || saved === 'bold') {
    currentTheme = saved;
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', saved);
    }
    listeners.forEach((fn) => fn(saved));
  }
  return currentTheme;
}

export async function setTheme(theme: ThemeMode): Promise<void> {
  currentTheme = theme;
  await localPersistence.set(STORAGE_KEYS.userTheme, theme);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
  }
  listeners.forEach((fn) => fn(theme));
}

export function useTheme(): [ThemeMode, (t: ThemeMode) => void] {
  const [theme, setT] = useState<ThemeMode>(currentTheme);
  useEffect(() => {
    listeners.add(setT);
    return () => {
      listeners.delete(setT);
    };
  }, []);
  return [theme, (next) => void setTheme(next)];
}

export function ThemeScope({
  theme,
  children,
}: {
  theme?: ThemeMode;
  children: React.ReactNode;
}) {
  const [active] = useTheme();
  return (
    <div data-theme={theme ?? active} className="cm-theme-scope min-h-screen">
      {children}
    </div>
  );
}
