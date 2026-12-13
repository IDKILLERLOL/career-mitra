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
