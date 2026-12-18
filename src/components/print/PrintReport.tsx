"use client";

import { useOptimization } from "@/components/providers/OptimizationProvider";
import { buildInsight } from "@/lib/optimization/insights";
import { SHAPE_META } from "@/lib/optimization/shape-meta";
import { PDF_DERIVATIONS } from "@/lib/export/derivation-text";
import { formatInputVolume } from "@/lib/export/report-data";
import { formatDimensionsPlain } from "@/lib/export/copy";
import {
  formatArea,
  formatFlexible,
  formatPercentDelta,
  formatVolumePrecise,
} from "@/lib/optimization/format";
import { VOLUME_UNITS } from "@/lib/math/units";

/**
 * Print-only academic report. Hidden on screen; the print stylesheet hides the
 * interactive app shell and reveals this clean, paginated document instead.
 */
export function PrintReport() {
  const { reportData, results, comparison, finalConclusion, applied } =
    useOptimization();
  const insight = buildInsight(comparison, applied.normalizedCm3);
  const unitLabel = VOLUME_UNITS[reportData.inputUnit].label;

  return (
    <article className="print-report" aria-label="Printable optimization report">
      <header className="print-header">
        <div className="print-brand-row">
          <div>
            <p className="print-kicker">Advanced Calculus Project · Report</p>
            <h1 className="print-title">Smart Container Optimizer</h1>
            <p className="print-subtitle">
              Surface-area optimization under a fixed volume constraint
            </p>
          </div>
          <div className="print-header-chip">
            <span>Best of {comparison.selected.length}</span>
            <strong>
              {SHAPE_META[comparison.winner.shape].name}
            </strong>
          </div>
        </div>
      </header>

      <section className="print-meta-grid" aria-label="Inputs">
        <div className="print-meta-tile">
          <span className="print-meta-label">Input volume</span>
          <strong>{formatInputVolume(reportData)}</strong>
        </div>
        <div className="print-meta-tile">
          <span className="print-meta-label">Normalized volume</span>
          <strong>{formatFlexible(reportData.normalizedVolumeCm3, 6)} cm³</strong>
        </div>
        <div className="print-meta-tile">
          <span className="print-meta-label">Shapes compared</span>
          <strong>
            {comparison.selected.map((shape) => SHAPE_META[shape].name).join(", ")}
          </strong>
        </div>
      </section>
      <p className="print-unit-note">
        1 cm³ = 1 ml and 1 liter = 1,000 cm³. The input {formatInputVolume(reportData)}{" "}
        is normalized to {formatFlexible(reportData.normalizedVolumeCm3, 6)} cm³, the
        volume used for every shape below. All surface areas are in cm².
      </p>

      <section className="print-best-choice">
        <div>
          <p className="print-kicker">
            {comparison.hasComparison
              ? "Best choice among the selected shapes"
              : "Only selected shape"}
          </p>
          <h2>{insight.winnerName}</h2>
        </div>
        <p className="print-best-area">{insight.winnerAreaLabel}</p>
        <p className="print-best-summary">{insight.summary}</p>
      </section>

      <section className="print-section">
        <h2 className="print-section-title">Ranked results</h2>
        <p className="print-section-lede">
          Sorted from smallest to largest minimum surface area. “vs. best” shows the extra
          surface area relative to the best selected option.
        </p>
        <table className="print-table">
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Shape</th>
              <th scope="col">Optimal dimensions</th>
              <th scope="col">Min. surface area</th>
              <th scope="col">vs. best</th>
              <th scope="col">Verified volume</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {comparison.ranking.map((entry) => {
              const result = results[entry.shape];
              return (
                <tr key={entry.shape} className={entry.isWinner ? "is-winner" : undefined}>
                  <td>{entry.rank}</td>
                  <td>
                    <strong>{SHAPE_META[entry.shape].name}</strong>
                    {entry.isWinner ? (
                      <span className="print-best-mark">Best choice</span>
                    ) : null}
                  </td>
                  <td>{formatDimensionsPlain(result)}</td>
                  <td className="print-num">{formatArea(entry.surfaceAreaCm2)}</td>
                  <td className="print-num">
                    {entry.isWinner ? "Best" : formatPercentDelta(entry.vsBestPercent)}
                  </td>
                  <td>
                    {formatVolumePrecise(result.verifiedVolumeCm3)}{" "}
                    <span className="print-check">
                      ({result.volumeVerified ? "check passed" : "check failed"})
                    </span>
                  </td>
                  <td>{result.statusLabel}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="print-section">
        <h2 className="print-section-title">Results in detail</h2>
        <div className="print-shape-list">
          {comparison.ranking.map((entry) => {
            const result = results[entry.shape];
            const meta = SHAPE_META[entry.shape];
            const isWinner = entry.isWinner;
            const comparisonLine = isWinner
              ? comparison.hasComparison
                ? "Lowest surface area among the selected shapes."
                : "Only selected shape — add another shape to compare."
              : `${formatPercentDelta(entry.vsBestPercent)} more surface area than the ${
                  SHAPE_META[comparison.winner.shape].proseName
                }.`;
            return (
              <div
                key={entry.shape}
                className={`print-shape ${isWinner ? "is-winner" : ""}`.trim()}
              >
                <div className="print-shape-head">
                  <h3>
                    {meta.name}
                    {isWinner ? <span className="print-best-mark">Best choice</span> : null}
                  </h3>
                  <strong className="print-shape-area">
                    {formatArea(result.surfaceAreaCm2)}
                  </strong>
                </div>
                <div className="print-shape-grid">
                  <p>
                    <span>Optimal dimensions</span>
                    <strong>{formatDimensionsPlain(result)}</strong>
                  </p>
                  <p>
                    <span>Verified volume</span>
                    <strong>
                      {formatVolumePrecise(result.verifiedVolumeCm3)} —{" "}
                      {result.volumeVerified ? "check passed" : "check failed"}
                    </strong>
                  </p>
                  <p>
                    <span>Optimization status</span>
                    <strong>{result.statusLabel}</strong>
                  </p>
                  <p>
                    <span>Comparison</span>
                    <strong>{comparisonLine}</strong>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="print-section print-derivations">
        <h2 className="print-section-title">Mathematical derivations</h2>
        <p className="print-section-lede">
          Every formula is general in V &gt; 0; the numerical results above are obtained by
          substituting V = {formatFlexible(reportData.normalizedVolumeCm3, 6)} cm³ into these
          closed-form expressions.
        </p>
        {PDF_DERIVATIONS.map((derivation) => (
          <div key={derivation.title} className="print-derivation">
            <h3>{derivation.title}</h3>
            {derivation.steps.map((step, index) =>
              step.kind === "formula" ? (
                <p key={index} className="print-formula">
                  {step.value}
                </p>
              ) : (
                <p key={index} className="print-derivation-text">
                  {step.value}
                </p>
              ),
            )}
          </div>
        ))}
      </section>

      <section className="print-section print-conclusion">
        <h2 className="print-section-title">Conclusion and scope</h2>
        <p>{finalConclusion.selectedParagraph}</p>
        <p>{finalConclusion.fullModelParagraph}</p>
        <div className="print-theorem">
          <h3>Scope of the result</h3>
          <p>{finalConclusion.theoremParagraph}</p>
        </div>
      </section>

      <footer className="print-footer">
        <p>
          Smart Container Optimizer · Advanced Calculus Project · Generated locally in your
          browser — no account required.
        </p>
        <p>
          Input unit: {unitLabel} · Engine version {reportData.run.engineVersion}
        </p>
      </footer>
    </article>
  );
}
