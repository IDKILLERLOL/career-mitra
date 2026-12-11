import { useState } from "react";
import { PREDETERMINED_INTERESTS } from "../lib/stages";

export default function InterestPicker({ interests = [], onChange }) {
  const [customInput, setCustomInput] = useState("");

  const toggleInterest = (item) => {
    const exists = interests.some((i) => i.toLowerCase() === item.toLowerCase());
    if (exists) {
      onChange(interests.filter((i) => i.toLowerCase() !== item.toLowerCase()));
    } else if (interests.length < 20) {
      onChange([...interests, item]);
    }
  };

  const addCustom = () => {
    const val = customInput.trim();
    if (!val) return;
    if (!interests.some((i) => i.toLowerCase() === val.toLowerCase()) && interests.length < 20) {
      onChange([...interests, val]);
    }
    setCustomInput("");
  };

  const customOnes = interests.filter(
    (i) => !PREDETERMINED_INTERESTS.some((p) => p.toLowerCase() === i.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-md">
      <div className="flex flex-wrap gap-sm">
        {PREDETERMINED_INTERESTS.map((item) => {
          const active = interests.some((i) => i.toLowerCase() === item.toLowerCase());
          return (
            <button
              key={item}
              type="button"
              onClick={() => toggleInterest(item)}
              className={`cm-pill cursor-pointer transition-colors ${
                active
                  ? "cm-primary-soft cm-on-primary-soft border-[color:var(--primary)]"
                  : "hover:[border-color:var(--primary)]"
              }`}
            >
              <span className="font-label text-label-md">{item}</span>
              {active && (
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  check
                </span>
              )}
            </button>
          );
        })}
        {customOnes.map((item) => (
          <span key={item} className="cm-pill cm-primary-soft cm-on-primary-soft !pr-sm border-[color:var(--primary)]">
            <span className="font-label text-label-md">{item}</span>
            <button
              type="button"
              onClick={() => toggleInterest(item)}
              aria-label={`Remove ${item}`}
              className="inline-flex items-center justify-center w-5 h-5 rounded-full hover:[background-color:var(--surface)]"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                close
              </span>
            </button>
          </span>
        ))}
      </div>

      <div className="flex gap-sm">
        <input
          type="text"
          className="cm-input flex-1"
          maxLength={40}
          placeholder="Not listed? Add your own interest…"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addCustom();
            }
          }}
        />
        <button type="button" onClick={addCustom} className="cm-btn cm-btn-secondary shrink-0">
          Add
        </button>
      </div>
    </div>
  );
}
