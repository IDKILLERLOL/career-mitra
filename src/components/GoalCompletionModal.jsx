import { useState } from "react";
import { auth } from "../lib/firebase";

function readImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      image.onload = () => {
        const scale = Math.min(1, 900 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.68));
      };
      image.onerror = reject;
      image.src = String(reader.result || "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function GoalCompletionModal({ goal, mode = "complete", onClose, onVerified }) {
  const isProgressMode = mode === "progress";
  const [proofText, setProofText] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [imageName, setImageName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > 5_000_000) {
      setError("Please choose an image smaller than 5 MB.");
      return;
    }
    try {
      setImageDataUrl(await readImage(file));
      setImageName(file.name);
      setError("");
    } catch {
      setError("Could not read that image.");
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!proofText.trim() && !imageDataUrl) {
      setError("Add a short explanation or upload a picture of your result.");
      return;
    }
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setError("Please sign in again before submitting proof.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const token = await currentUser.getIdToken();
      const response = await fetch("/api/verify-goal-proof", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          goalId: goal.id,
          mode: isProgressMode ? "progress" : "complete",
          goal: {
            title: goal.title,
            category: goal.category,
            deadline: goal.deadline || "",
            progress: goal.progress || 0,
          },
          proofText: proofText.trim().slice(0, 2000),
          imageDataUrl,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.approved) {
        throw new Error(
          result.reason ||
            (isProgressMode
              ? "The evidence was not clear enough to verify progress."
              : "The proof was not strong enough to verify this goal.")
        );
      }
      if (isProgressMode) {
        onVerified({
          mode: "progress",
          progress: result.progress,
          lastProgressProof: result.progressProof,
        });
      } else {
        onVerified({
          mode: "complete",
          progress: 100,
          completedAt: result.completedAt,
          completionProof: result.completionProof,
        });
      }
    } catch (err) {
      setError(err?.message || "Could not verify this goal right now.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-lg" role="dialog" aria-modal="true" aria-labelledby="goal-proof-title">
      <form onSubmit={submit} className="cm-card cm-shadow-2 w-full max-w-lg p-2xl flex flex-col gap-lg">
        <div>
          <h2 id="goal-proof-title" className="font-headline text-headline-md font-bold cm-text">
            {isProgressMode ? "Verify progress with AI" : "Show your completed goal"}
          </h2>
          <p className="font-body text-body-md cm-muted mt-xs">
            {isProgressMode
              ? `Share what you have completed so far for “${goal.title}”. AI will verify your evidence and update your progress (up to 99%).`
              : `Add evidence for “${goal.title}”. AI verification is required before this goal can reach 100% or award XP.`}
          </p>
        </div>
        <div>
          <label className="cm-label" htmlFor="goal-proof-text">
            {isProgressMode ? "What progress did you make?" : "What did you complete?"}
          </label>
          <textarea
            id="goal-proof-text"
            className="cm-input min-h-28"
            maxLength={2000}
            placeholder="Describe the result, link, milestone, or outcome you achieved…"
            value={proofText}
            onChange={(event) => setProofText(event.target.value)}
          />
        </div>
        <div>
          <label className="cm-label" htmlFor="goal-proof-image">Upload proof image (optional)</label>
          <input id="goal-proof-image" type="file" accept="image/*" onChange={handleImage} className="cm-input" />
          {imageName && <p className="font-label text-label-sm cm-muted mt-xs">Selected: {imageName}</p>}
          {imageDataUrl && <img src={imageDataUrl} alt="Completion proof preview" className="mt-sm max-h-40 w-full object-contain border cm-border" />}
        </div>
        {error && <p role="alert" className="font-body text-body-md cm-danger-ink">{error}</p>}
        <div className="flex justify-end gap-sm">
          <button type="button" onClick={onClose} className="cm-btn cm-btn-secondary" disabled={busy}>Cancel</button>
          <button type="submit" className="cm-btn cm-btn-primary" disabled={busy}>
            {busy ? "Verifying…" : isProgressMode ? "Verify progress" : "Submit for verification"}
          </button>
        </div>
      </form>
    </div>
  );
}
