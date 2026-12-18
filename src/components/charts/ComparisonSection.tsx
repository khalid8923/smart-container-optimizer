"use client";

import dynamic from "next/dynamic";
import {
  ArrowDown,
  ChartColumnBig,
  Gauge,
  Lightbulb,
  Table2,
  TrendingDown,
  Trophy,
} from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ShapeGlyph } from "@/components/ui/ShapeGlyph";
import {
  formatAdaptive,
  formatArea,
  formatPercent,
  formatPercentDelta,
  formatVolumeCompact,
} from "@/lib/optimization/format";
import { percentLessThan } from "@/lib/optimization/engine";
import { SHAPE_META } from "@/lib/optimization/shape-meta";
import type { ChartDatum } from "./SurfaceAreaChart";
import type { ShapeOptimizationResult } from "@/types/optimization";

const SurfaceAreaChart = dynamic(
  () => import("./SurfaceAreaChart").then((mod) => mod.SurfaceAreaChart),
  {
    ssr: false,
    loading: () => (
      <div className="chart-area chart-skeleton" aria-hidden="true">
        <div className="chart-skeleton-bars">
          <span style={{ height: "86%" }} />
          <span style={{ height: "74%" }} />
          <span style={{ height: "62%" }} />
        </div>
      </div>
    ),
  },
);

function formatTableDimensions(result: ShapeOptimizationResult): string {
  if (result.shape === "cube") {
    return `side ${formatAdaptive(result.dimensions.side)} cm`;
  }
  if (result.shape === "cylinder") {
    return `r ${formatAdaptive(result.dimensions.radius)} cm · h ${formatAdaptive(result.dimensions.height)} cm`;
  }
  return `r ${formatAdaptive(result.dimensions.radius)} cm`;
}

function formatRankingDimensions(result: ShapeOptimizationResult): string {
  if (result.shape === "cube") {
    return `side ${formatAdaptive(result.dimensions.side)} cm`;
  }
  if (result.shape === "cylinder") {
    return `r ${formatAdaptive(result.dimensions.radius)} · h ${formatAdaptive(result.dimensions.height)} cm`;
  }
  return `r ${formatAdaptive(result.dimensions.radius)} cm`;
}

export function ComparisonSection() {
  const {
    comparison,
    results,
    insight,
    applied,
    scrollTo,
  } = useOptimization();

  const volumeLabel = formatVolumeCompact(applied.normalizedCm3);
  const winner = comparison.winner;
  const winnerMeta = SHAPE_META[winner.shape];
  const largestEntry = comparison.ranking[comparison.ranking.length - 1];
  const hasComparison = comparison.hasComparison;
  const materialSavedPercent = hasComparison
    ? percentLessThan(comparison.bestSurfaceAreaCm2, largestEntry.surfaceAreaCm2)
    : 0;
  const materialSavedArea = hasComparison
    ? largestEntry.surfaceAreaCm2 - comparison.bestSurfaceAreaCm2
    : 0;
  const maxDelta = Math.max(
    ...comparison.ranking.map((entry) => entry.vsBestPercent),
    1e-9,
  );

  const chartData: ChartDatum[] = comparison.chartOrder.map((shape) => {
    const result = results[shape];
    const meta = SHAPE_META[shape];
    return {
      shape,
      name: meta.shortName,
      fullName: meta.name,
      area: result.surfaceAreaCm2,
      areaLabel: formatArea(result.surfaceAreaCm2),
      isWinner: comparison.winner.shape === shape,
    };
  });

  const chartAriaLabel =
    `Bar chart of minimum surface area at ${volumeLabel}, sorted from largest to smallest. ` +
    chartData
      .map(
        (datum) =>
          `${datum.fullName}: ${datum.areaLabel}${datum.isWinner ? " (best choice)" : ""}`,
      )
      .join("; ") +
    ".";

  return (
    <section
      id="comparison"
      className="section comparison-section"
      aria-labelledby="comparison-heading"
    >
      <div className="container">
        <SectionHeading
          eyebrow="03 · Comparison analytics"
          titleId="comparison-heading"
          title={
            <>
              See how the shapes <span className="title-accent">stack up.</span>
            </>
          }
          description={`Absolute surface areas, percentage gaps, and a clear efficiency ranking for V = ${volumeLabel}.`}
          actions={
            <span className="context-pill">
              <ChartColumnBig size={16} strokeWidth={2.2} aria-hidden="true" />
              <span className="context-pill-label">Comparing at</span>
              <strong>V = {volumeLabel}</strong>
            </span>
          }
        />

        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-icon kpi-icon--blue" aria-hidden="true">
              <Gauge size={20} strokeWidth={2.1} />
            </span>
            <div className="kpi-body">
              <p className="kpi-label">Lowest surface area</p>
              <p className="kpi-value">
                {formatAdaptive(comparison.bestSurfaceAreaCm2)}
                <span className="kpi-unit">cm²</span>
              </p>
              <p className="kpi-meta">
                {winnerMeta.shortName} at V = {volumeLabel}
              </p>
            </div>
          </div>

          <div className="kpi-card kpi-card--winner">
            <span className="kpi-icon kpi-icon--peach" aria-hidden="true">
              <Trophy size={20} strokeWidth={2.1} />
            </span>
            <div className="kpi-body">
              <p className="kpi-label">Best choice</p>
              <p className="kpi-value kpi-value--name">{winnerMeta.name}</p>
              <p className="kpi-meta">
                {hasComparison
                  ? `Smallest area of ${comparison.selected.length} selected shapes`
                  : "Only selected shape"}
              </p>
            </div>
          </div>

          <div className="kpi-card">
            <span className="kpi-icon kpi-icon--pink" aria-hidden="true">
              <TrendingDown size={20} strokeWidth={2.1} />
            </span>
            <div className="kpi-body">
              <p className="kpi-label">Material saved vs. largest</p>
              {hasComparison ? (
                <>
                  <p className="kpi-value">
                    {formatPercent(materialSavedPercent)}
                    <span className="kpi-unit">less</span>
                  </p>
                  <p className="kpi-meta">
                    {formatArea(materialSavedArea)} less than the{" "}
                    {SHAPE_META[largestEntry.shape].proseName}
                  </p>
                </>
              ) : (
                <>
                  <p className="kpi-value kpi-value--empty">Add a shape</p>
                  <p className="kpi-meta">
                    Select at least two shapes to measure the savings.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="analytics-grid">
          <div className="analytics-card chart-card">
            <div className="card-head-row">
              <div>
                <h3 className="card-title">Minimum surface area by shape</h3>
                <p className="card-subtitle">
                  Lower bars mean less material for the same volume.
                </p>
              </div>
              <span className="order-pill">
                {hasComparison ? "Largest → smallest" : "Single shape"}
              </span>
            </div>

            <SurfaceAreaChart data={chartData} ariaLabel={chartAriaLabel} />

            <div className="chart-foot">
              <span className={`chart-foot-dot chart-foot-dot--${winner.shape}`} aria-hidden="true" />
              <p>
                {insight.allThreeSelected
                  ? "Each optimum scales as k · V^(2/3), so these proportions repeat at every volume."
                  : "Percent gaps compare each selected shape's minimum area with the best selected option."}
              </p>
            </div>
          </div>

          <div className="analytics-card ranking-card">
            <div className="card-head-row">
              <div>
                <h3 className="card-title">Efficiency ranking</h3>
                <p className="card-subtitle">Smallest surface area first.</p>
              </div>
            </div>

            <ol className="ranking-list">
              {comparison.ranking.map((entry) => {
                const result = results[entry.shape];
                const meta = SHAPE_META[entry.shape];
                const isWinner = entry.isWinner;
                const barWidth = isWinner
                  ? 0
                  : Math.max(12, (entry.vsBestPercent / maxDelta) * 100);

                return (
                  <li
                    key={entry.shape}
                    className={`ranking-row ${isWinner ? "is-winner" : ""}`.trim()}
                  >
                    <div className="ranking-main">
                      <span className={`ranking-rank ${isWinner ? "is-winner" : ""}`.trim()}>
                        {entry.rank}
                      </span>
                      <span
                        className={`ranking-swatch ranking-swatch--${entry.shape}`}
                        aria-hidden="true"
                      >
                        <ShapeGlyph shape={entry.shape} size={17} strokeWidth={2.2} />
                      </span>
                      <div className="ranking-info">
                        <p className="ranking-name">
                          {meta.name}
                          {isWinner ? <span className="ranking-best-tag">Best</span> : null}
                        </p>
                        <p className="ranking-dims">{formatRankingDimensions(result)}</p>
                      </div>
                      <p className="ranking-area">
                        {formatAdaptive(entry.surfaceAreaCm2)}
                        <span> cm²</span>
                      </p>
                    </div>

                    <div className="ranking-bar-row">
                      <div className="ranking-bar-track" aria-hidden="true">
                        <span
                          className={`ranking-bar-fill ranking-bar-fill--${entry.shape}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                      <span className={`ranking-delta ${isWinner ? "is-best" : ""}`.trim()}>
                        {isWinner
                          ? hasComparison
                            ? "Lowest surface area"
                            : "Only shape selected"
                          : `${formatPercentDelta(entry.vsBestPercent)} vs. best`}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="ranking-insight">
              <span className="ranking-insight-icon" aria-hidden="true">
                <TrendingDown size={17} strokeWidth={2.2} />
              </span>
              <div>
                <p className="ranking-insight-title">Material takeaway</p>
                <p className="ranking-insight-text">
                  {insight.savingsSentence ??
                    "Select a second shape to reveal the percentage difference in surface area."}
                </p>
                {insight.missingSphereNote ? (
                  <p className="ranking-insight-note">{insight.missingSphereNote}</p>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="analytics-card table-card">
          <div className="card-head-row">
            <div>
              <h3 className="card-title">
                <Table2 size={19} strokeWidth={2.1} aria-hidden="true" />
                Side-by-side comparison
              </h3>
              <p className="card-subtitle">
                Ranked from smallest to largest surface area. “vs. best” shows the extra
                surface area relative to the best selected option.
              </p>
            </div>
            <span className="order-pill">
              {comparison.selected.length} of 3 selected
            </span>
          </div>

          <div className="table-scroll" role="region" aria-label="Comparison table" tabIndex={0}>
            <table className="comparison-table">
              <caption className="sr-only">
                Surface-area comparison at {volumeLabel}, sorted from smallest to largest
                surface area.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="col-rank">
                    Rank
                  </th>
                  <th scope="col">Shape</th>
                  <th scope="col" className="col-details">
                    Optimal dimensions
                  </th>
                  <th scope="col" className="col-area">
                    Min. surface area
                  </th>
                  <th scope="col" className="col-delta">
                    vs. best
                  </th>
                  <th scope="col" className="col-details">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparison.ranking.map((entry) => {
                  const result = results[entry.shape];
                  const meta = SHAPE_META[entry.shape];
                  return (
                    <tr key={entry.shape} className={entry.isWinner ? "is-winner" : undefined}>
                      <td className="col-rank">
                        <span className={`table-rank ${entry.isWinner ? "is-winner" : ""}`.trim()}>
                          {entry.rank}
                        </span>
                      </td>
                      <td>
                        <span className="table-shape">
                          <span
                            className={`table-swatch table-swatch--${entry.shape}`}
                            aria-hidden="true"
                          >
                            <ShapeGlyph shape={entry.shape} size={15} strokeWidth={2.2} />
                          </span>
                          <span className="table-shape-name">
                            {meta.name}
                            {entry.isWinner ? (
                              <span className="table-best-mark">Best choice</span>
                            ) : null}
                          </span>
                        </span>
                      </td>
                      <td className="col-details table-dims">
                        {formatTableDimensions(result)}
                      </td>
                      <td className="col-area table-area">
                        {formatArea(entry.surfaceAreaCm2)}
                      </td>
                      <td className="col-delta">
                        {entry.isWinner ? (
                          <span className="vs-best-marker">Best</span>
                        ) : (
                          <span className="vs-best-more">
                            {formatPercentDelta(entry.vsBestPercent)}
                          </span>
                        )}
                      </td>
                      <td className="col-details table-status">{result.statusLabel}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="comparison-conclusion">
          <span className="comparison-conclusion-icon" aria-hidden="true">
            <Lightbulb size={22} strokeWidth={2.1} />
          </span>
          <div className="comparison-conclusion-copy">
            <p className="eyebrow eyebrow--flush">What the comparison shows</p>
            <p className="comparison-conclusion-text">{insight.summary}</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-conclusion"
            onClick={() => scrollTo("mathematics")}
          >
            Open the derivations
            <ArrowDown size={17} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
