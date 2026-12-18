"use client";

import {
  ArrowUpRight,
  BadgeCheck,
  CircleCheck,
  CircleDot,
  Info,
  Move3d,
  TrendingDown,
  Trophy,
} from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { LazyShapeCanvas } from "@/components/visualization/LazyShapeCanvas";
import { MathTex } from "@/components/ui/MathTex";
import { ShapeGlyph } from "@/components/ui/ShapeGlyph";
import {
  formatAdaptive,
  formatArea,
  formatPercent,
  formatVolumePrecise,
} from "@/lib/optimization/format";
import { SHAPE_META } from "@/lib/optimization/shape-meta";
import type {
  ComparisonSummary,
  RankingEntry,
  ShapeOptimizationResult,
} from "@/types/optimization";

interface ResultCardProps {
  result: ShapeOptimizationResult;
  entry: RankingEntry;
  comparison: ComparisonSummary;
}

const STATUS_ICONS = {
  cube: BadgeCheck,
  cylinder: BadgeCheck,
  sphere: CircleDot,
} as const;

function DimensionChips({ result }: { result: ShapeOptimizationResult }) {
  if (result.shape === "cube") {
    return (
      <>
        <span className="dim-chip">
          <span className="dim-key">side</span>
          <span className="dim-eq">=</span>
          <span className="dim-val">{formatAdaptive(result.dimensions.side)} cm</span>
        </span>
        <span className="dim-chip dim-chip--relation">
          <span className="dim-val">x = y = z</span>
        </span>
      </>
    );
  }

  if (result.shape === "cylinder") {
    return (
      <>
        <span className="dim-chip">
          <span className="dim-key">r</span>
          <span className="dim-eq">=</span>
          <span className="dim-val">{formatAdaptive(result.dimensions.radius)} cm</span>
        </span>
        <span className="dim-chip">
          <span className="dim-key">h</span>
          <span className="dim-eq">=</span>
          <span className="dim-val">{formatAdaptive(result.dimensions.height)} cm</span>
        </span>
        <span className="dim-chip dim-chip--relation">
          <span className="dim-val">h = 2r</span>
        </span>
      </>
    );
  }

  return (
    <span className="dim-chip">
      <span className="dim-key">r</span>
      <span className="dim-eq">=</span>
      <span className="dim-val">{formatAdaptive(result.dimensions.radius)} cm</span>
    </span>
  );
}

function StatusFootnote({ shape }: { shape: ShapeOptimizationResult["shape"] }) {
  if (shape === "cube") {
    return (
      <p className="result-footnote">
        Hessian test passed:{" "}
        <MathTex tex="S_{xx} = 4 > 0,\; D = 12 > 0" /> — a local minimum and, by AM–GM,
        the best rectangular box.
      </p>
    );
  }
  if (shape === "cylinder") {
    return (
      <p className="result-footnote">
        Strictly convex:{" "}
        <MathTex tex="S''(r) = 12\pi > 0" /> for every{" "}
        <MathTex tex="r > 0" />, so the critical point is the global minimum for closed
        cylinders.
      </p>
    );
  }
  return (
    <p className="result-footnote">
      Once V is fixed, no shape parameter remains — evaluated as a fixed-volume
      candidate and compared directly.
    </p>
  );
}

export function ResultCard({ result, entry, comparison }: ResultCardProps) {
  const { applied } = useOptimization();
  const reducedMotion = usePrefersReducedMotion();
  const meta = SHAPE_META[result.shape];
  const isWinner = entry.isWinner;
  const hasComparison = comparison.hasComparison;
  const winnerName = SHAPE_META[comparison.winner.shape].proseName;
  const volumeLabel = formatVolumePrecise(result.verifiedVolumeCm3);
  const StatusIcon = STATUS_ICONS[result.shape];

  const dimensionSummary =
    result.shape === "cube"
      ? `side ${formatAdaptive(result.dimensions.side)} centimetres`
      : result.shape === "cylinder"
        ? `radius ${formatAdaptive(result.dimensions.radius)} centimetres and height ${formatAdaptive(result.dimensions.height)} centimetres`
        : `radius ${formatAdaptive(result.dimensions.radius)} centimetres`;

  return (
    <article
      className={`result-card result-card--${result.shape} ${isWinner ? "is-winner" : ""}`.trim()}
      aria-labelledby={`result-name-${result.shape}`}
      data-shape={result.shape}
    >
      <div className="result-card-head">
        <div className="result-identity">
          <span className={`result-icon result-icon--${result.shape}`} aria-hidden="true">
            <ShapeGlyph shape={result.shape} size={20} strokeWidth={2.1} />
          </span>
          <div>
            <h3 id={`result-name-${result.shape}`} className="result-name">
              {meta.name}
            </h3>
            <p className="result-rank">
              {hasComparison
                ? `Rank #${entry.rank} of ${comparison.selected.length} by surface area`
                : "Only selected shape"}
            </p>
          </div>
        </div>

        {isWinner ? (
          <span className="winner-badge">
            <Trophy size={15} strokeWidth={2.2} aria-hidden="true" />
            BEST CHOICE
          </span>
        ) : (
          <span className="delta-badge">
            <span className="delta-badge-value">+{formatPercent(entry.vsBestPercent)}</span>
            <span className="delta-badge-label">vs. best</span>
          </span>
        )}
      </div>

      <div className={`result-preview result-preview--${result.shape}`}>
        <LazyShapeCanvas
          variant="result"
          shape={result.shape}
          volumeCm3={applied.normalizedCm3}
          reducedMotion={reducedMotion}
          label={`3D preview of the optimal ${meta.proseName} at ${volumeLabel}: ${dimensionSummary}. Drag to rotate.`}
        />
        <span className="preview-hint">
          <Move3d size={14} aria-hidden="true" />
          Drag to rotate
        </span>
      </div>

      <div className="dimension-chips" role="group" aria-label="Optimal dimensions">
        <DimensionChips result={result} />
      </div>

      <div className="result-area-block">
        <p className="metric-label">Minimum surface area</p>
        <p className="result-area">
          <span className="result-area-value">{formatAdaptive(result.surfaceAreaCm2)}</span>
          <span className="result-area-unit">cm²</span>
        </p>

        {isWinner ? (
          hasComparison ? (
            <p className="compare-note compare-note--best">
              <TrendingDown size={15} strokeWidth={2.2} aria-hidden="true" />
              Lowest surface area of the {comparison.selected.length} selected shapes
            </p>
          ) : (
            <p className="compare-note compare-note--neutral">
              <Info size={15} strokeWidth={2.2} aria-hidden="true" />
              Only selected shape — add another to compare
            </p>
          )
        ) : (
          <p className="compare-note compare-note--more">
            <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
            {formatPercent(entry.vsBestPercent)} more surface area than the {winnerName}
          </p>
        )}
      </div>

      <dl className="result-facts">
        <div className="fact-row">
          <dt className="fact-label">Verified volume</dt>
          <dd className="fact-value fact-value--ok">
            <CircleCheck size={15} strokeWidth={2.3} aria-hidden="true" />
            {volumeLabel}
          </dd>
        </div>
        <div className="fact-row">
          <dt className="fact-label">Optimization status</dt>
          <dd>
            <span className={`status-chip status-chip--${result.shape}`}>
              <StatusIcon size={15} strokeWidth={2.2} aria-hidden="true" />
              {result.statusLabel}
            </span>
          </dd>
        </div>
      </dl>

      <StatusFootnote shape={result.shape} />

      <span className="sr-only">
        Minimum surface area {formatArea(result.surfaceAreaCm2)}.{" "}
        {isWinner
          ? "Best choice among the selected shapes."
          : `${formatPercent(entry.vsBestPercent)} more surface area than the best option.`}
      </span>
    </article>
  );
}
