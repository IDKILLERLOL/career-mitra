import { useState } from "react";
import { validateGoalStep } from "../services/goals/goalStepValidation";

const difficultyLabel = { easy: "Easy", medium: "Medium", hard: "Hard" };

function needsLearning(path, goal) {
  if (typeof path.requiresLearning === "boolean") return path.requiresLearning;
  return goal?.category === "Learning" || path.steps?.some((step) => step.requiresLearning);
}

export default function GoalRoadmap({ roadmap, goal, onSelectPath, onStepValidated }) {
  const [validating, setValidating] = useState({});
  const [validations, setValidations] = useState({});
  const [localSelectedPathId, setLocalSelectedPathId] = useState(goal?.selectedPathId || "");
  if (!roadmap?.paths?.length) return null;

  const activePathId = goal?.selectedPathId || localSelectedPathId;
  const selectedPath =
    roadmap.paths.length === 1
      ? roadmap.paths[0]
      : roadmap.paths.find((p) => p.id === activePathId) || null;

  const validateStep = async (path, step, stepKey) => {
    setValidating((current) => ({ ...current, [stepKey]: true }));
    const result = await validateGoalStep({
      goalTitle: goal?.title || "Personal goal",
      goalCategory: goal?.category,
      pathTitle: path.title,
      step,
    });
    setValidating((current) => ({ ...current, [stepKey]: false }));
    if (result) {
      const alreadyValidated = Boolean(validations[stepKey]);
      setValidations((current) => ({ ...current, [stepKey]: result }));
      if (!alreadyValidated && result.verdict !== "incorrect" && typeof onStepValidated === "function") {
        onStepValidated(step, result);
      }
    }
  };

  return (
    <section className="cm-roadmap cm-surface-2 border cm-border p-lg" aria-label="Goal roadmap">
      <div className="flex items-center gap-sm mb-md">
        <span className="material-symbols-outlined cm-ink" aria-hidden="true">route</span>
        <div>
          <h4 className="font-headline text-headline-sm font-bold cm-text">
            {roadmap.paths.length > 1 ? "Choose your route" : "Your goal roadmap"}
          </h4>
          <p className="font-body text-body-md cm-muted">
            {roadmap.paths.length > 1
              ? "Multiple feasible routes discovered from start to finish."
              : "A focused step-by-step route from start to finish."}
          </p>
        </div>
      </div>
      {roadmap.sources?.length > 0 && (
        <div className="p-sm mb-md rounded-sm cm-surface border cm-border">
          <p className="font-label text-label-sm cm-text">Grounded sources used by Gemini</p>
          <div className="flex flex-wrap gap-sm mt-xs">
            {roadmap.sources.map((source) => (
              <a key={source.url} href={source.url} target="_blank" rel="noreferrer" className="font-label text-label-sm cm-ink hover:underline">
                {source.title || source.url} ↗
              </a>
            ))}
          </div>
        </div>
      )}
      <div className="cm-roadmap-node cm-roadmap-start">
        <strong className="cm-text">{roadmap.start?.title || "Start here"}</strong>
        <span className="cm-muted">{roadmap.start?.description}</span>
      </div>
      <div className="grid grid-cols-1 gap-md mt-md">
        {!selectedPath ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
            {roadmap.paths.map((path) => (
              <article key={path.id} className="cm-roadmap-path cm-surface border cm-border p-md flex flex-col justify-between gap-sm">
                <div>
                  <div className="flex items-center justify-between gap-sm">
                    <h5 className="font-label text-label-lg font-semibold cm-text">{path.title}</h5>
                    <span className="cm-pill text-label-sm">{difficultyLabel[path.difficulty] || path.difficulty}</span>
                  </div>
                  <p className="font-label text-label-sm cm-muted mt-xs">
                    {needsLearning(path, goal) ? "Includes learning topics" : "No syllabus topics needed"}
                  </p>
                  <p className="font-body text-body-md cm-muted mt-xs">{path.summary}</p>
                  {path.steps?.length > 0 && (
                    <ol className="flex flex-col gap-xs mt-sm pt-sm border-t cm-border">
                      {path.steps.map((step, idx) => (
                        <li key={step.id || idx} className="font-body text-body-sm cm-muted">
                          <strong className="cm-text">{idx + 1}. {step.title}</strong>
                          {" — "}
                          <span>
                            {step.successCheck || (step.requiresLearning ? "Complete the linked course or pass a quiz." : "Complete and validate this step.")}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLocalSelectedPathId(path.id);
                    onSelectPath?.(path);
                  }}
                  className="cm-btn cm-btn-primary mt-sm w-full"
                >
                  Choose this path to build roadmap
                </button>
              </article>
            ))}
          </div>
        ) : (
          [selectedPath].map((path) => (
            <article key={path.id} className="cm-roadmap-path cm-surface border cm-border p-md ring-2 ring-[var(--primary)]">
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <div>
                  <h5 className="font-label text-label-lg font-semibold cm-text">{path.title}</h5>
                  <p className="font-label text-label-sm cm-muted mt-xs">
                    {needsLearning(path, goal) ? "Includes learning topics" : "No syllabus topics needed"}
                  </p>
                </div>
                <div className="flex items-center gap-sm">
                  <span className="cm-pill text-label-sm">{difficultyLabel[path.difficulty] || path.difficulty}</span>
                  {roadmap.paths.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLocalSelectedPathId("")}
                      className="font-label text-label-sm cm-ink hover:underline"
                    >
                      Change route
                    </button>
                  )}
                </div>
              </div>
              <p className="font-body text-body-md cm-muted mt-xs">{path.summary}</p>
              <ol className="flex flex-col gap-sm mt-md">
              {path.steps?.map((step, index) => (
                <li key={step.id || index} className="flex items-start gap-sm">
                  <span className="cm-roadmap-step-number">{index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-xs">
                      <p className="font-label text-label-md cm-text">{step.title}</p>
                      {step.isCritical && (
                        <span className="cm-pill font-label text-label-xs cm-primary-soft cm-on-primary-soft border-[color:var(--primary)]">
                          Required Milestone
                        </span>
                      )}
                    </div>
                    <p className="font-body text-body-md cm-muted">{step.description}</p>
                    <p className="font-label text-label-sm cm-ink">{difficultyLabel[step.difficulty] || step.difficulty} · {step.estimatedDays} days{step.requiresLearning ? " · syllabus" : ""}</p>
                    <p className="font-body text-body-sm cm-muted mt-xs">
                      <strong className="cm-text">To validate this step:</strong>{" "}
                      {step.successCheck || (step.requiresLearning ? "Complete the linked course or pass a quiz on this topic." : "Complete the action above and submit your evidence.")}
                    </p>
                    {step.resources?.length > 0 && (
                      <div className="flex flex-wrap gap-sm mt-xs">
                        {step.resources.map((resource) => resource.url ? (
                          <a key={`${step.id}-${resource.url}`} href={resource.url} target="_blank" rel="noreferrer" className="font-label text-label-sm cm-ink hover:underline">
                            {resource.title} ↗
                          </a>
                        ) : resource.searchQuery ? (
                          <a key={`${step.id}-${resource.searchQuery}`} href={`https://www.google.com/search?q=${encodeURIComponent(resource.searchQuery)}`} target="_blank" rel="noreferrer" className="font-label text-label-sm cm-ink hover:underline">
                            Search: {resource.searchQuery} ↗
                          </a>
                        ) : null)}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-sm mt-xs">
                      <button
                        type="button"
                        onClick={() => validateStep(path, step, `${path.id}:${step.id || index}`)}
                        disabled={validating[`${path.id}:${step.id || index}`]}
                        className="cm-btn cm-btn-secondary !min-h-[32px] !py-0 !px-sm font-label text-label-sm"
                      >
                        {validating[`${path.id}:${step.id || index}`] ? "Checking…" : "Validate step"}
                      </button>
                      {validations[`${path.id}:${step.id || index}`] && (
                        <span className={`font-label text-label-sm ${validations[`${path.id}:${step.id || index}`].verdict === "correct" ? "cm-success-ink" : "cm-danger-ink"}`}>
                          {validations[`${path.id}:${step.id || index}`].verdict === "correct" ? "Correct" : validations[`${path.id}:${step.id || index}`].verdict === "needs_changes" ? "Needs changes" : "Incorrect"}
                        </span>
                      )}
                    </div>
                    {validations[`${path.id}:${step.id || index}`] && (
                      <p className="font-body text-body-sm cm-muted mt-xs">
                        {validations[`${path.id}:${step.id || index}`].rationale}{validations[`${path.id}:${step.id || index}`].correction ? ` ${validations[`${path.id}:${step.id || index}`].correction}` : ""}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </article>
        ))
        )}
      </div>
      <div className="cm-roadmap-node cm-roadmap-end mt-md">
        <strong className="cm-text">{roadmap.end?.title || "Verified outcome"}</strong>
        <span className="cm-muted">{roadmap.end?.description}</span>
      </div>
    </section>
  );
}

export function GoalRecommendations({ monitor }) {
  if (!monitor) return null;
  const courses = monitor.courseRecommendations || [];
  const opportunities = monitor.opportunityRecommendations || [];
  return (
    <section className="cm-surface-2 border cm-border p-lg" aria-label="AI goal guidance">
      <div className="flex items-center gap-sm">
        <span className="material-symbols-outlined cm-ink" aria-hidden="true">auto_awesome</span>
        <div>
          <h4 className="font-label text-label-lg font-semibold cm-text">AI progress check</h4>
          <p className="font-body text-body-md cm-muted">{monitor.summary}</p>
        </div>
      </div>
      <p className="font-label text-label-md cm-ink mt-sm">Next action: {monitor.nextAction}</p>
      {(courses.length > 0 || opportunities.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md mt-md">
          {courses.length > 0 && <div><p className="font-label text-label-md cm-text">Relevant courses</p>{courses.map((item) => <p key={item.title} className="font-body text-body-md cm-muted mt-xs">{item.title} — {item.reason}</p>)}</div>}
          {opportunities.length > 0 && <div><p className="font-label text-label-md cm-text">Relevant opportunities</p>{opportunities.map((item) => <p key={item.title} className="font-body text-body-md cm-muted mt-xs">{item.title} — {item.reason}</p>)}</div>}
        </div>
      )}
    </section>
  );
}
