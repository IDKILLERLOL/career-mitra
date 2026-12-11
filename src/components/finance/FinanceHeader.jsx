import React from "react";

export default function FinanceHeader({ onAddTransaction, onImportCsv }) {
  return (
    <header className="bg-light-surface border-b border-light-border px-xl lg:px-3xl py-lg flex flex-wrap items-center justify-between gap-md">
      <div>
        <h1
          className="font-headline text-headline-lg text-light-text"
          data-design-text-token="headline-lg"
        >
          Money
        </h1>
        <p
          className="font-body text-body-md text-light-text-muted"
          data-design-text-token="body-md"
        >
          Clear numbers, no guesswork
        </p>
      </div>
      <div className="flex items-center gap-sm">
        <button
          type="button"
          onClick={onImportCsv}
          className="inline-flex items-center justify-center gap-sm min-h-5xl px-lg py-md rounded-sm border border-light-border bg-light-surface text-light-text hover:bg-light-surface-2"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            upload_file
          </span>
          <span className="font-label text-label-md">Import CSV</span>
        </button>
        <button
          type="button"
          onClick={onAddTransaction}
          data-component-id="button-primary"
          data-component-type="button"
          data-component-variant="primary"
          className="inline-flex items-center justify-center gap-sm min-h-5xl px-2xl py-md rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-lg" data-design-text-token="label-lg">
            Add transaction
          </span>
        </button>
      </div>
    </header>
  );
}
