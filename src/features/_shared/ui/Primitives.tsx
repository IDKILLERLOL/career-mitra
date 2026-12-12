'use client';

import React from 'react';
import { getSourceTierMeta } from '../credibility';
import type { SourceRef } from '../types';
import { Icon } from './Icon';

/* ---------------- Button ---------------- */

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

const BTN_VARIANTS = {
  primary:
    'bg-cm-primary text-cm-on-primary hover:bg-cm-primary-hover border border-transparent',
  secondary:
    'bg-cm-surface text-cm-text border border-cm-border hover:border-cm-primary hover:bg-cm-surface-2',
  ghost:
    'bg-transparent text-cm-muted hover:text-cm-text hover:bg-cm-surface-2 border border-transparent',
  danger: 'bg-danger text-on-danger hover:opacity-90 border border-transparent',
};

const BTN_SIZES = {
  sm: 'min-h-[38px] px-3 text-label-sm rounded-sm',
  md: 'min-h-[44px] px-4 text-label-md rounded-sm',
  lg: 'min-h-[48px] px-5 text-label-lg rounded-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`cm-focus-ring inline-flex items-center justify-center gap-2 font-label transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${BTN_VARIANTS[variant]} ${BTN_SIZES[size]} ${className}`}
      {...props}
    />
  );
}

/* ---------------- Card ---------------- */

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'sm' | 'md' | 'lg';
}

const CARD_PAD = {
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({ padding = 'lg', className = '', ...props }: CardProps) {
  return (
    <div
      className={`cm-card cm-border bg-cm-surface border border-cm-border rounded-md shadow-sm ${CARD_PAD[padding]} ${className}`}
      {...props}
    />
  );
}

/* ---------------- Badge & Chip ---------------- */

export interface BadgeProps {
  children: React.ReactNode;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  className?: string;
}

const BADGE_TONES = {
  primary: 'bg-cm-primary-soft text-cm-on-primary-soft border-transparent',
  success: 'bg-success/15 text-success border-success/30',
  warning: 'bg-warning/15 text-warning border-warning/30',
  danger: 'bg-danger/15 text-danger border-danger/30',
  neutral: 'bg-cm-surface-2 text-cm-text border-cm-border',
};

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-label text-label-sm tabular-nums ${BADGE_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export function Chip({ selected = false, className = '', ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`cm-focus-ring min-h-[42px] px-4 rounded-sm font-label text-label-md inline-flex items-center gap-2 border transition-all duration-150 active:scale-[0.97] ${
        selected
          ? 'bg-cm-primary text-cm-on-primary border-cm-primary'
          : 'bg-cm-surface text-cm-text border-cm-border hover:border-cm-primary hover:bg-cm-surface-2'
      } ${className}`}
      {...props}
    />
  );
}

/* ---------------- SourceCredibilityChip ---------------- */

export function SourceCredibilityChip({
  source,
  showLink = false,
}: {
  source: SourceRef;
  showLink?: boolean;
}) {
  const meta = getSourceTierMeta(source?.tier) ?? getSourceTierMeta('T4');
  const hasUrl = Boolean(source?.url && source.url.startsWith('http'));
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 font-label text-label-sm text-cm-muted">
      <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`} aria-hidden="true" />
      <Icon name={meta.icon} size="sm" className={meta.textClass} />
      <span className="text-cm-text font-medium">{meta.label}</span>
      <span aria-hidden="true">·</span>
      {showLink && hasUrl ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="cm-focus-ring underline decoration-cm-border hover:text-cm-primary inline-flex items-center gap-1"
        >
          <span>{source.name}</span>
          <Icon name="open_in_new" size="sm" />
        </a>
      ) : (
        <span>{source?.name || 'CareerMitra'}</span>
      )}
      <span className="text-cm-muted">({source?.tier || 'T2'}{source?.asOf ? ` · ${source.asOf}` : ''})</span>
    </span>
  );
}

/* ---------------- Segmented ---------------- */

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (v: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex p-1 rounded-full bg-cm-surface-2 border border-cm-border ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`cm-focus-ring min-h-[38px] px-4 rounded-full font-label text-label-md transition-colors ${
              active
                ? 'bg-cm-surface text-cm-text border border-cm-border shadow-sm'
                : 'text-cm-muted hover:text-cm-text border border-transparent'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- ProgressBar ---------------- */

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <div className="flex items-center justify-between font-label text-label-sm text-cm-muted">
          <span>{label}</span>
          <span className="tabular-nums text-cm-text">{clamped}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-full h-2.5 rounded-full bg-cm-surface-2 overflow-hidden border border-cm-border"
      >
        <div
          className="h-full bg-cm-primary transition-all duration-300"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

/* ---------------- Skeleton & EmptyState ---------------- */

export function Skeleton({ className = 'h-24 w-full' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-cm-surface-2 ${className}`} />;
}

export function EmptyState({
  icon = 'search_off',
  title,
  body,
  action,
}: {
  icon?: string;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="text-center py-12 flex flex-col items-center gap-3">
      <div className="w-12 h-12 rounded-full bg-cm-surface-2 border border-cm-border flex items-center justify-center text-cm-muted">
        <Icon name={icon} size="lg" />
      </div>
      <h3 className="font-headline text-headline-md text-cm-text">{title}</h3>
      <p className="font-body text-body-md text-cm-muted max-w-md">{body}</p>
      {action && <div className="mt-2">{action}</div>}
    </Card>
  );
}
