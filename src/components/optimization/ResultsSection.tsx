"use client";

import { CircleAlert, Info, Volume2 } from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { formatVolumeCompact } from "@/lib/optimization/format";
import { ResultCard } from "./ResultCard";
import { ResultsToolbar } from "./ResultsToolbar";

export function ResultsSection() {
  const {
    comparison,
    applied,
    isShowingLastValid,
    scrollTo,
    requestInputFocus,
  } = useOptimization();

  const volumeLabel = formatVolumeCompact(applied.normalizedCm3);
  const rankingByShape = new Map(comparison.ranking.map((entry) => [entry.shape, entry]));

  return (
    <section id="results" className="section results-section" aria-labelledby="results-heading">
      <div className="container">
        <SectionHeading
          eyebrow="02 · Results"
          titleId="results-heading"
          titleTabIndex={-1}
          title={
            <>
              Your optimal <span className="title-accent">containers.</span>
            </>
          }
          description="Each result is computed analytically for the same fixed volume — no numerical guesswork. The winning card is highlighted in pastel pink."
          actions={
            <span className="context-pill">
              <Volume2 size={16} strokeWidth={2.2} aria-hidden="true" />
              <span className="context-pill-label">Results for</span>
              <strong>V = {volumeLabel}</strong>
            </span>
          }
        />

        {isShowingLastValid ? (
          <div className="last-valid-alert" role="status">
            <span className="last-valid-icon" aria-hidden="true">
              <CircleAlert size={18} strokeWidth={2.2} />
            </span>
            <p>
              <strong>Input needs attention.</strong> Results still reflect the last valid
              volume, {volumeLabel}, until the entry is fixed.
            </p>
            <button
              type="button"
              className="btn btn-soft btn-alert-fix"
              onClick={() => {
                scrollTo("optimizer");
                requestInputFocus();
              }}
            >
              Fix volume
            </button>
          </div>
        ) : null}

        <ResultsToolbar />

        <div className="results-grid" data-count={comparison.results.length}>
          {comparison.results.map((result) => {
            const entry = rankingByShape.get(result.shape);
            if (!entry) return null;
            return (
              <ResultCard
                key={result.shape}
                result={result}
                entry={entry}
                comparison={comparison}
              />
            );
          })}
        </div>

        <p className="results-scope-note">
          <Info size={16} strokeWidth={2.1} aria-hidden="true" />
          <span>
            <strong>Reading the statuses:</strong> the cube and closed cylinder are proven
            minima within their own shape families. The sphere is a fixed-volume candidate —
            it wins this three-shape comparison, while its optimality among all closed
            surfaces is the classical isoperimetric theorem.
          </span>
        </p>
      </div>
    </section>
  );
}
