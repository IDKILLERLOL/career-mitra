'use client';

import { useCallback, useEffect, useState } from 'react';
import { EN_COPY, type CopyKey } from './copy/en';
import { HI_COPY } from './copy/hi';
import { localPersistence, STORAGE_KEYS } from './storage';
import type { Locale } from './types';

let currentLocale: Locale = 'en';
const listeners = new Set<(l: Locale) => void>();

export function getLocale(): Locale {
  return currentLocale;
}

export async function initLocale(): Promise<Locale> {
  const saved = await localPersistence.get<Locale>(STORAGE_KEYS.userLocale);
  if (saved === 'en' || saved === 'hi') {
    currentLocale = saved;
    listeners.forEach((fn) => fn(currentLocale));
  }
  return currentLocale;
}

export async function setLocale(locale: Locale): Promise<void> {
  currentLocale = locale;
  await localPersistence.set(STORAGE_KEYS.userLocale, locale);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
  listeners.forEach((fn) => fn(locale));
}

export function useLocale(): [Locale, (l: Locale) => void] {
  const [locale, setLoc] = useState<Locale>(currentLocale);
  useEffect(() => {
    listeners.add(setLoc);
    return () => {
      listeners.delete(setLoc);
    };
  }, []);
  return [locale, (l) => void setLocale(l)];
}

export function useCopy() {
  const [locale] = useLocale();
  return useCallback(
    (key: CopyKey): string => {
      const bridge =
        typeof window !== 'undefined'
          ? (window as unknown as { __cm?: { t?: (k: string) => string | undefined } }).__cm
          : undefined;
      const shellVal = bridge?.t?.(key);
      if (shellVal) return shellVal;
      return locale === 'hi' ? HI_COPY[key] : EN_COPY[key];
    },
    [locale],
  );
}
