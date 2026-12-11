import { useEffect, useState } from "react";

export const PAGE_SIZE = 8;

export function usePaged(total, pageSize = PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);
  return { page: Math.min(page, pageCount), setPage, pageCount };
}

export function SearchField({ value, onChange, placeholder = "Search…" }) {
  return (
    <div className="relative flex-1 min-w-[220px]">
      <span
        className="material-symbols-outlined absolute left-sm top-1/2 -translate-y-1/2 cm-muted text-headline-md"
        aria-hidden="true"
      >
        search
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="cm-input !pl-10 !min-h-[42px]"
      />
    </div>
  );
}

export function SelectField({ label, value, onChange, options }) {
  return (
    <label className="flex items-center gap-sm font-label text-label-sm cm-muted">
      <span className="whitespace-nowrap">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[42px] px-sm rounded-sm cm-surface border cm-border cm-text font-label text-label-sm"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const STATUS_META = {
  verified: { label: "Verified", cls: "text-success bg-success/10 border-success/40" },
  pending_verification: { label: "Pending", cls: "text-warning bg-warning/10 border-warning/40" },
  open: { label: "Open", cls: "text-warning bg-warning/10 border-warning/40" },
  reviewed: { label: "Reviewed", cls: "text-success bg-success/10 border-success/40" },
  resolved: { label: "Resolved", cls: "text-success bg-success/10 border-success/40" },
  dismissed: { label: "Dismissed", cls: "text-cm-muted bg-cm-surface-2 border-cm-border" },
};

export function StatusPill({ status }) {
  const meta = STATUS_META[status] || {
    label: status || "—",
    cls: "text-cm-muted bg-cm-surface-2 border-cm-border",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-sm py-xs font-label text-label-sm whitespace-nowrap ${meta.cls}`}
    >
      {meta.label}
    </span>
  );
}

export function formatWhen(value) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function Pagination({ page, setPage, pageCount, total, pageSize }) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-md pt-md border-t cm-border">
      <p className="font-label text-label-sm cm-muted tabular-nums">
        Showing {from}–{to} of {total}
      </p>
      <div className="flex items-center gap-sm">
        <button
          type="button"
          onClick={() => setPage(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="cm-btn cm-btn-secondary !min-h-[36px] !py-xs !px-md disabled:opacity-40"
        >
          Previous
        </button>
        <span className="font-label text-label-md cm-text tabular-nums">
          {page} / {pageCount}
        </span>
        <button
          type="button"
          onClick={() => setPage(Math.min(pageCount, page + 1))}
          disabled={page >= pageCount}
          className="cm-btn cm-btn-secondary !min-h-[36px] !py-xs !px-md disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function AdminPanel({ title, description, actions, children }) {
  return (
    <section className="cm-card cm-shadow-1 p-xl md:p-2xl flex flex-col gap-md">
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div>
          <h2 className="font-headline text-headline-md font-bold cm-text">{title}</h2>
          {description && <p className="font-body text-body-md cm-muted mt-xs">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-sm">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function EmptyRow({ children }) {
  return (
    <div className="p-xl rounded-sm cm-surface-2 border cm-border text-center">
      <p className="font-body text-body-md cm-muted">{children}</p>
    </div>
  );
}
