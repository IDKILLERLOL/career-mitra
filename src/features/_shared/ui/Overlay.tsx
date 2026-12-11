'use client';

import React, { useEffect } from 'react';
import { Icon } from './Icon';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function Drawer({ open, onClose, title, subtitle, children, footer }: DrawerProps) {
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end items-end md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full md:max-w-lg max-h-[90vh] md:max-h-full bg-cm-surface border-t md:border-t-0 md:border-l border-cm-border rounded-t-xl md:rounded-none flex flex-col shadow-xl">
        <header className="px-6 py-4 border-b border-cm-border flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-headline text-headline-md text-cm-text">{title}</h2>
            {subtitle && <p className="font-body text-body-md text-cm-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cm-focus-ring min-h-[44px] min-w-[44px] rounded-sm flex items-center justify-center text-cm-muted hover:text-cm-text hover:bg-cm-surface-2"
          >
            <Icon name="close" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <footer className="px-6 py-4 border-t border-cm-border bg-cm-surface-2/50">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
