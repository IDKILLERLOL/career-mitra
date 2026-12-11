import React, { useMemo, useState } from "react";
import {
  mapCsvRowsToTransactions,
  parseCsvText,
} from "../../services/finance/transactionsService";
import { formatINR } from "../../services/finance/financeConstants";

export default function CsvImportModal({ isOpen, existingTransactions, onClose, onImport }) {
  const [headers, setHeaders] = useState([]);
  const [rows, setRows] = useState([]);
  const [mapping, setMapping] = useState({ date: 0, description: 1, amount: 2, type: -1 });
  const [error, setError] = useState("");

  const previewItems = useMemo(() => {
    if (rows.length === 0) return [];
    return mapCsvRowsToTransactions(rows, mapping, existingTransactions);
  }, [rows, mapping, existingTransactions]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsvText(String(reader.result || ""));
      if (parsed.headers.length < 3 || parsed.rows.length === 0) {
        setError("CSV must have a header row and at least one transaction row.");
        setHeaders([]);
        setRows([]);
        return;
      }
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setMapping({
        date: 0,
        description: Math.min(1, parsed.headers.length - 1),
        amount: Math.min(2, parsed.headers.length - 1),
        type: parsed.headers.length > 3 ? 3 : -1,
      });
    };
    reader.readAsText(file);
  };

  const uniqueCount = previewItems.filter((i) => !i.isDuplicate).length;
  const duplicateCount = previewItems.length - uniqueCount;

  const handleConfirmImport = () => {
    const toImport = previewItems
      .filter((i) => !i.isDuplicate)
      .map(({ isDuplicate, ...rest }) => rest);
    onImport(toImport);
    setHeaders([]);
    setRows([]);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-light-surface border border-light-border rounded-md shadow-lg w-full max-w-2xl p-2xl flex flex-col gap-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 id="csv-modal-title" className="font-headline text-headline-md text-light-text">
            Import CSV Bank Statement
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-xs rounded-sm text-light-text-muted hover:text-light-text"
            aria-label="Close CSV import"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-md text-light-text-muted">
          Upload a CSV export from your bank. Transactions are auto-categorized and duplicates are
          skipped automatically.
        </p>

        <input
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="font-body text-body-md text-light-text"
        />

        {error && <p className="font-label text-label-sm text-danger">{error}</p>}

        {headers.length > 0 && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-md">
              {[
                { key: "date", label: "Date column" },
                { key: "description", label: "Description column" },
                { key: "amount", label: "Amount column" },
              ].map((field) => (
                <div key={field.key} className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-light-text">{field.label}</label>
                  <select
                    value={mapping[field.key]}
                    onChange={(e) =>
                      setMapping((prev) => ({ ...prev, [field.key]: Number(e.target.value) }))
                    }
                    className="rounded-sm border border-light-border bg-light-surface px-sm py-xs font-body text-body-md"
                  >
                    {headers.map((h, idx) => (
                      <option key={`${h}-${idx}`} value={idx}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-light-text">Type column</label>
                <select
                  value={mapping.type}
                  onChange={(e) =>
                    setMapping((prev) => ({ ...prev, type: Number(e.target.value) }))
                  }
                  className="rounded-sm border border-light-border bg-light-surface px-sm py-xs font-body text-body-md"
                >
                  <option value={-1}>None (default Expense)</option>
                  {headers.map((h, idx) => (
                    <option key={`${h}-${idx}`} value={idx}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between text-label-md">
              <span className="text-light-text">
                Preview: <strong>{uniqueCount}</strong> new,{" "}
                <strong className="text-warning">{duplicateCount}</strong> duplicates skipped
              </span>
            </div>

            <div className="border border-light-border rounded-sm divide-y divide-light-border max-h-60 overflow-y-auto">
              {previewItems.slice(0, 20).map((item, idx) => (
                <div
                  key={idx}
                  className={`px-md py-sm flex items-center justify-between gap-md ${
                    item.isDuplicate ? "opacity-50 bg-light-surface-2" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-body text-body-md text-light-text truncate">
                      {item.description}
                    </p>
                    <p className="font-label text-label-sm text-light-text-muted">
                      {item.date} · {item.category}
                      {item.isDuplicate ? " · Duplicate" : ""}
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-light-text tabular-nums shrink-0">
                    {item.type === "income" ? "+" : "-"}
                    {formatINR(item.amount)}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="flex items-center justify-end gap-sm">
          <button
            type="button"
            onClick={onClose}
            className="min-h-5xl px-lg py-sm rounded-sm border border-light-border text-light-text hover:bg-light-surface-2 font-label text-label-md"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={uniqueCount === 0}
            onClick={handleConfirmImport}
            className="min-h-5xl px-xl py-sm rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover disabled:opacity-50 font-label text-label-md"
          >
            Import {uniqueCount} transactions
          </button>
        </div>
      </div>
    </div>
  );
}
