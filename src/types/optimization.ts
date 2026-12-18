/**
 * Shared domain types for the optimization engine and the presentation layer.
 * Keeping these free of React and Three.js makes the mathematical core portable
 * and straightforward to unit test.
 */

export const SHAPE_IDS = ["cube", "cylinder", "sphere"] as const;
export type ShapeId = (typeof SHAPE_IDS)[number];

/** Derivation panels: one per shape plus the side-by-side comparison proof. */
export type DerivationId = ShapeId | "comparison";

export const VOLUME_UNIT_IDS = ["cm3", "ml", "l"] as const;
export type VolumeUnit = (typeof VOLUME_UNIT_IDS)[number];

export type CalculationStatus =
  | "local-minimum-verified"
  | "global-minimum-verified"
  | "fixed-volume-candidate";

export interface CuboidDimensions {
  x: number;
  y: number;
  z: number;
  /** Equal edge length x = y = z at the optimum. */
  side: number;
}

export interface CylinderDimensions {
  radius: number;
  height: number;
}

export interface SphereDimensions {
  radius: number;
}

interface BaseOptimizationResult {
  shape: ShapeId;
  requestedVolumeCm3: number;
  verifiedVolumeCm3: number;
  /** |V_calculated - V_requested| / V_requested */
  relativeVolumeError: number;
  volumeVerified: boolean;
  surfaceAreaCm2: number;
  status: CalculationStatus;
  statusLabel: string;
}

export interface CuboidOptimizationResult extends BaseOptimizationResult {
  shape: "cube";
  dimensions: CuboidDimensions;
  secondDerivativeTest: {
    /** S_xx = 4V / x^3 evaluated at the critical point. */
    sxx: number;
    /** S_yy = 4V / y^3 evaluated at the critical point. */
    syy: number;
    /** S_xy = 2. */
    sxy: number;
    /** D = S_xx * S_yy - (S_xy)^2. */
    hessianDet: number;
    positiveDefinite: boolean;
  };
}

export interface CylinderOptimizationResult extends BaseOptimizationResult {
  shape: "cylinder";
  dimensions: CylinderDimensions;
  /** S''(r) = 4*pi + 4V/r^3 evaluated at the critical point. */
  secondDerivative: number;
}

export interface SphereOptimizationResult extends BaseOptimizationResult {
  shape: "sphere";
  dimensions: SphereDimensions;
}

export type ShapeOptimizationResult =
  | CuboidOptimizationResult
  | CylinderOptimizationResult
  | SphereOptimizationResult;

/** Per-shape results keep their concrete dimension types. */
export interface OptimizationResultMap {
  cube: CuboidOptimizationResult;
  cylinder: CylinderOptimizationResult;
  sphere: SphereOptimizationResult;
}

export interface RankingEntry {
  shape: ShapeId;
  /** 1-based rank, smallest surface area first. */
  rank: number;
  surfaceAreaCm2: number;
  /** Percentage more surface area than the best candidate; 0 for the winner. */
  vsBestPercent: number;
  isWinner: boolean;
}

export interface ComparisonSummary {
  /** Selected shapes in canonical presentation order. */
  selected: ShapeId[];
  /** Selected results in canonical presentation order (cube, cylinder, sphere). */
  results: ShapeOptimizationResult[];
  /** Ascending by surface area (smallest first). */
  ranking: RankingEntry[];
  /** Descending by surface area (largest first) — used by the bar chart. */
  chartOrder: ShapeId[];
  winner: ShapeOptimizationResult;
  bestSurfaceAreaCm2: number;
  hasComparison: boolean;
}

export interface OptimizationRun {
  engineVersion: string;
  volumeCm3: number;
  results: OptimizationResultMap;
  comparison: ComparisonSummary;
}
