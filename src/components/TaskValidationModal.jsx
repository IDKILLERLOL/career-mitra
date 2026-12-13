import { useCallback, useEffect, useState } from "react";
import { apiAuthHeaders } from "../lib/apiAuth";
import { generateGeminiJson, hasValidGeminiKey } from "../lib/gemini";
import {
  buildTaskValidationAssessment,
  evaluateTaskValidationLocally,
  normalizeTopicStudyGuide,
} from "../lib/learningEngine";

async function postValidationApi(payload) {
  try {
    const res = await fetch("/api/learn-ai", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await apiAuthHeaders()) },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default function TaskValidationModal({
  task,
  topic,
  onClose,
  onOpenStudyGuide,
  onValidationPassed,
  showToast,
}) {
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [evaluation, setEvaluation] = useState(null);

  const loadAssessment = useCallback(async () => {
    setLoadingQuestions(true);
    setEvaluation(null);
    setAnswers({});

    const guide = normalizeTopicStudyGuide(topic || { title: task?.topicTitle });
    const topicPayload = {
      id: topic?.id || task?.topicId || "",
      title: topic?.title || task?.topicTitle || "Topic",
      subject: topic?.subject || task?.subject || "Syllabus",
      chapter: topic?.chapter || task?.chapter || "Core",
      subtopics: topic?.subtopics || [],
      studyGuide: guide,
    };

    const apiRes = await postValidationApi({
      action: "generate-task-validation",
      task,
      topic: topicPayload,
      count: 3,
    });

    if (apiRes && Array.isArray(apiRes.questions) && apiRes.questions.length > 0) {
      setQuestions(apiRes.questions);
      setLoadingQuestions(false);
      return;
    }

    if (hasValidGeminiKey()) {
      const prompt = `Generate EXACTLY 3 multiple-choice concept verification questions strictly from this study task and Study Guide.
All 4 options per question MUST be similar in character length.
Task: ${JSON.stringify(task)}
Topic & Study Guide: ${JSON.stringify(topicPayload)}
Return ONLY valid JSON: { "questions": [{ "id": "q-1", "conceptTitle": "...", "question": "...", "options": ["...", "...", "...", "..."], "correctIndex": 0, "explanation": "..." }] }`;
      const geminiRes = await generateGeminiJson(prompt, { temperature: 0.25, timeoutMs: 10000 }).catch(
        () => null,
      );
      if (geminiRes && Array.isArray(geminiRes.questions) && geminiRes.questions.length > 0) {
        setQuestions(geminiRes.questions);
        setLoadingQuestions(false);
        return;
      }
    }

    setQuestions(buildTaskValidationAssessment({ task, topic: topicPayload, count: 3 }));
    setLoadingQuestions(false);
  }, [task, topic]);

  useEffect(() => {
    void loadAssessment();
  }, [loadAssessment]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, submitting]);

  const answeredCount = Object.keys(answers).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!allAnswered || submitting) {
      showToast?.("Answer all concept check questions to run AI validation.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const orderedAnswers = questions.map((_, idx) => answers[idx]);
      const guide = normalizeTopicStudyGuide(topic || { title: task?.topicTitle });
      const topicPayload = {
        id: topic?.id || task?.topicId || "",
        title: topic?.title || task?.topicTitle || "Topic",
        subject: topic?.subject || task?.subject || "Syllabus",
        studyGuide: guide,
      };

      let evalResult = await postValidationApi({
        action: "evaluate-task-validation",
        task,
        topic: topicPayload,
        questions,
        answers: orderedAnswers,
      });

      if (!evalResult || typeof evalResult.passed !== "boolean") {
        evalResult = evaluateTaskValidationLocally({
          task,
          topic: topicPayload,
          questions,
          answers: orderedAnswers,
        });
      }

      if (evalResult.passed) {
        await onValidationPassed?.(evalResult);
      } else {
        showToast?.(
          `Validation not passed (${evalResult.score}/${evalResult.total}). Review the Study Guide concepts and try again.`,
          "error",
        );
      }
      setEvaluation(evalResult);
    } catch (err) {
      console.error("Validation error:", err);
      showToast?.("Could not complete AI validation right now. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-lg overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-validation-title"
    >
      <div className="cm-card cm-shadow-2 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <header className="px-2xl py-lg border-b cm-border flex items-start justify-between gap-md">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-xs mb-xs">
              <span className="cm-pill cm-primary-soft cm-on-primary-soft !py-0.5 !px-sm font-label text-label-sm">
                AI Progress Validation
              </span>
              {task?.topicTitle && (
                <span className="cm-pill !py-0.5 !px-sm font-label text-label-sm cm-muted">
                  {task.topicTitle}
                </span>
              )}
            </div>
            <h2 id="task-validation-title" className="font-headline text-headline-md font-bold cm-text">
              {task?.taskTitle || "Verify study task"}
            </h2>
            <p className="font-body text-body-md cm-muted mt-xs">
              Pass this brief Study Guide concept check (at least 2 of 3 correct) so the AI can mark this task Completed and update your daily progress.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close validation modal"
            className="cm-theme-toggle !w-10 !h-10 cm-surface-2 border cm-border cm-text shrink-0"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-2xl py-xl">
          {loadingQuestions ? (
            <div className="py-2xl flex flex-col items-center gap-md text-center">
              <span className="material-symbols-outlined text-[40px] cm-ink animate-pulse" aria-hidden="true">
                auto_awesome
              </span>
              <p className="font-body text-body-md cm-muted">
                Preparing Study Guide verification questions…
              </p>
            </div>
          ) : evaluation ? (
            <div className="flex flex-col gap-lg">
              <div
                className="p-lg rounded-sm border-2 flex items-start gap-md cm-surface-2"
                style={{ borderColor: evaluation.passed ? "#8B5CF6" : "var(--danger)" }}
              >
                <span
                  className="material-symbols-outlined text-headline-lg shrink-0"
                  style={{ color: evaluation.passed ? "#8B5CF6" : "var(--danger)" }}
                  aria-hidden="true"
                >
                  {evaluation.passed ? "verified" : "error_outline"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-headline text-headline-sm font-bold cm-text">
                    {evaluation.passed
                      ? `Verified & Completed (${evaluation.score}/${evaluation.total})`
                      : `Not Passed Yet (${evaluation.score}/${evaluation.total} · Need ${evaluation.passThreshold}/${evaluation.total})`}
                  </p>
                  <p className="font-body text-body-md cm-muted mt-xs">{evaluation.feedbackSummary}</p>
                  {!evaluation.passed && evaluation.missedConcepts?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-xs mt-sm">
                      <span className="font-label text-label-sm cm-text">Review:</span>
                      {evaluation.missedConcepts.map((c) => (
                        <span
                          key={c}
                          className="cm-pill !py-0.5 !px-sm font-label text-label-sm cm-danger-ink"
                          style={{ borderColor: "var(--danger)" }}
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-sm">
                {(evaluation.results || []).map((r, idx) => (
                  <div key={r.id || idx} className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-xs">
                    <div className="flex items-center justify-between gap-sm">
                      <span className="font-label text-label-sm cm-muted">{r.conceptTitle}</span>
                      <span
                        className={`font-label text-label-sm ${
                          r.isCorrect ? "cm-success-ink" : "cm-danger-ink"
                        }`}
                      >
                        {r.isCorrect ? "Correct" : "Review needed"}
                      </span>
                    </div>
                    <p className="font-label text-label-md cm-text">{r.question}</p>
                    <p className="font-body text-body-sm cm-muted">{r.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <form id="task-validation-form" onSubmit={handleSubmit} className="flex flex-col gap-xl">
              {questions.map((q, qIdx) => (
                <fieldset key={q.id || qIdx} className="flex flex-col gap-sm">
                  <legend className="font-headline text-headline-sm font-bold cm-text mb-xs">
                    {qIdx + 1}. {q.question}
                  </legend>
                  <div className="flex flex-col gap-xs">
                    {(q.options || []).map((opt, optIdx) => {
                      const picked = answers[qIdx] === optIdx;
                      return (
                        <button
                          key={`${qIdx}-${optIdx}`}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                          aria-pressed={picked}
                          className={`p-md rounded-sm border text-left font-body text-body-md transition-colors cursor-pointer ${
                            picked
                              ? "cm-primary-soft cm-on-primary-soft border-[color:var(--primary)] font-medium"
                              : "cm-surface-2 cm-border cm-text hover:border-[color:var(--primary)]"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </form>
          )}
        </div>

        <footer className="px-2xl py-lg border-t cm-border cm-surface-2 flex flex-wrap items-center justify-between gap-md">
          {evaluation ? (
            evaluation.passed ? (
              <button type="button" onClick={onClose} className="cm-btn cm-btn-primary ml-auto">
                Done
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onOpenStudyGuide?.(topic);
                    onClose();
                  }}
                  className="cm-btn cm-btn-secondary"
                >
                  <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                    menu_book
                  </span>
                  <span>Review Study Guide</span>
                </button>
                <button type="button" onClick={() => void loadAssessment()} className="cm-btn cm-btn-primary">
                  Retry Validation
                </button>
              </>
            )
          ) : (
            <>
              <span className="font-label text-label-sm cm-muted">
                {answeredCount} of {questions.length} answered
              </span>
              <div className="flex items-center gap-sm">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={onClose}
                  className="cm-btn cm-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="task-validation-form"
                  disabled={loadingQuestions || !allAnswered || submitting}
                  className="cm-btn cm-btn-primary"
                >
                  {submitting ? "Validating…" : "Submit for AI Validation"}
                </button>
              </div>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
