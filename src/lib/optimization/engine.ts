import {
  ENGINE_VERSION,
  MAX_VOLUME_CM3,
  MIN_VOLUME_CM3,
} from "@/lib/math/constants";
import { optimizeCuboid } from "@/lib/math/cuboid";
import { optimizeClosedCylinder } from "@/lib/math/cylinder";
import { optimizeSphere } from "@/lib/math/sphere";
import { assertPositiveFinite } from "@/lib/math/validation";
import {
  SHAPE_IDS,
  type ComparisonSummary,
  type OptimizationResultMap,
  type OptimizationRun,
  type RankingEntry,
  type ShapeId,
  type ShapeOptimizationResult,
} from "@/types/optimization";

/**
 * Computes all three analytical optima for one normalized volume (cm³).
 * No numerical answers are hardcoded: every value is derived from V.
 */
export function optimizeAllShapes(volumeCm3: number): OptimizationResultMap {
  assertPositiveFinite(volumeCm3, "Volume");
  return {
    cube: optimizeCuboid(volumeCm3),
    cylinder: optimizeClosedCylinder(volumeCm3),
    sphere: optimizeSphere(volumeCm3),
  };
}

/** Returns valid, unique shape ids in canonical order. Throws on an empty set. */
export function normalizeSelectedShapes(selected: readonly ShapeId[]): ShapeId[] {
  const selectedSet = new Set(selected);
  const normalized = SHAPE_IDS.filter((shape) => selectedSet.has(shape));
  if (normalized.length === 0) {
    throw new RangeError("Select at least one shape to compare.");
  }
  return normalized;
}

/**
 * Compares the selected shapes by surface area.
 *  - Ranking: ascending (smallest surface area first).
 *  - vsBestPercent: (S_i − S_best) / S_best × 100.
 *  - chartOrder: descending (largest bar first), matching the comparison chart.
 */
export function buildComparison(
  results: OptimizationResultMap,
  selected: readonly ShapeId[],
): ComparisonSummary {
  const ids = normalizeSelectedShapes(selected);
  const selectedResults = ids.map((id) => results[id]);

  const sorted = [...selectedResults].sort((a, b) => {
    if (a.surfaceAreaCm2 === b.surfaceAreaCm2) {
      return SHAPE_IDS.indexOf(a.shape) - SHAPE_IDS.indexOf(b.shape);
    }
    return a.surfaceAreaCm2 - b.surfaceAreaCm2;
  });

  const winner = sorted[0];
  const bestArea = winner.surfaceAreaCm2;

  const ranking: RankingEntry[] = sorted.map((result, index) => {
    const rawDelta = ((result.surfaceAreaCm2 - bestArea) / bestArea) * 100;
    return {
      shape: result.shape,
      rank: index + 1,
      surfaceAreaCm2: result.surfaceAreaCm2,
      vsBestPercent: index === 0 || Math.abs(rawDelta) < 1e-12 ? 0 : rawDelta,
      isWinner: index === 0,
    };
  });

  return {
    selected: ids,
    results: selectedResults,
    ranking,
    chartOrder: [...sorted].reverse().map((result) => result.shape),
    winner,
    bestSurfaceAreaCm2: bestArea,
    hasComparison: ids.length > 1,
  };
}

/** Convenience wrapper used by the UI and exports. */
export function createOptimizationRun(
  volumeCm3: number,
  selected: readonly ShapeId[],
): OptimizationRun {
  assertPositiveFinite(volumeCm3, "Volume");
  const results = optimizeAllShapes(volumeCm3);
  return {
    engineVersion: ENGINE_VERSION,
    volumeCm3,
    results,
    comparison: buildComparison(results, selected),
  };
}

export function getResult(
  results: OptimizationResultMap,
  shape: ShapeId,
): ShapeOptimizationResult {
  return results[shape];
}

/** Percentage less surface area that the baseline uses compared with another shape. */
export function percentLessThan(bestSurfaceArea: number, otherSurfaceArea: number): number {
  if (!Number.isFinite(bestSurfaceArea) || !Number.isFinite(otherSurfaceArea) || otherSurfaceArea <= 0) {
    return 0;
  }
  return (1 - bestSurfaceArea / otherSurfaceArea) * 100;
}

export { MAX_VOLUME_CM3, MIN_VOLUME_CM3 };
