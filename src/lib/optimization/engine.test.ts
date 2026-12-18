import { describe, expect, it } from "vitest";
import {
  buildComparison,
  createOptimizationRun,
  optimizeAllShapes,
  percentLessThan,
} from "./engine";
import { formatAdaptive, formatArea, formatLength, formatPercentDelta, formatVolumeCompact } from "./format";
import type { ShapeId } from "@/types/optimization";

const REFERENCE_VOLUME = 333;
const ALL_SHAPES: ShapeId[] = ["cube", "cylinder", "sphere"];

describe("optimization engine — 333 cm³ reference run", () => {
  const results = optimizeAllShapes(REFERENCE_VOLUME);

  it("matches the published validation targets (not hardcoded — recomputed here)", () => {
    expect(results.cube.dimensions.side).toBeCloseTo(6.93, 2);
    expect(results.cube.surfaceAreaCm2).toBeCloseTo(288.26, 2);
    expect(results.cylinder.dimensions.radius).toBeCloseTo(3.76, 2);
    expect(results.cylinder.dimensions.height).toBeCloseTo(7.51, 2);
    expect(results.cylinder.surfaceAreaCm2).toBeCloseTo(265.96, 2);
    expect(results.sphere.dimensions.radius).toBeCloseTo(4.30, 2);
    expect(results.sphere.surfaceAreaCm2).toBeCloseTo(232.33, 2);
  });

  it("gives every candidate the same requested volume and verifies each reconstruction", () => {
    for (const shape of ALL_SHAPES) {
      const result = results[shape];
      expect(result.requestedVolumeCm3).toBe(REFERENCE_VOLUME);
      expect(result.verifiedVolumeCm3).toBeCloseTo(REFERENCE_VOLUME, 9);
      expect(result.volumeVerified).toBe(true);
      expect(result.surfaceAreaCm2).toBeGreaterThan(0);
      expect(result.relativeVolumeError).toBeLessThan(1e-10);
    }
  });

  it("ranks sphere < cylinder < cube with correct percentage differences", () => {
    const comparison = buildComparison(results, ALL_SHAPES);

    expect(comparison.ranking.map((entry) => entry.shape)).toEqual(["sphere", "cylinder", "cube"]);
    expect(comparison.winner.shape).toBe("sphere");
    expect(comparison.bestSurfaceAreaCm2).toBeCloseTo(results.sphere.surfaceAreaCm2, 12);
    expect(comparison.hasComparison).toBe(true);

    const [sphere, cylinder, cube] = comparison.ranking;
    expect(sphere.rank).toBe(1);
    expect(sphere.isWinner).toBe(true);
    expect(sphere.vsBestPercent).toBe(0);
    expect(cylinder.rank).toBe(2);
    expect(cylinder.vsBestPercent).toBeCloseTo(14.471424, 5);
    expect(cube.rank).toBe(3);
    expect(cube.vsBestPercent).toBeCloseTo(24.070098, 5);
    expect(comparison.chartOrder).toEqual(["cube", "cylinder", "sphere"]);
  });

  it("computes how much less material the winner uses than each rival", () => {
    // Sphere uses ~12.64% less than the optimal cylinder and ~19.40% less than the cube.
    expect(percentLessThan(results.sphere.surfaceAreaCm2, results.cylinder.surfaceAreaCm2)).toBeCloseTo(12.64195, 4);
    expect(percentLessThan(results.sphere.surfaceAreaCm2, results.cube.surfaceAreaCm2)).toBeCloseTo(19.4004, 3);
    expect(percentLessThan(100, 100)).toBe(0);
    expect(percentLessThan(50, 100)).toBe(50);
    expect(percentLessThan(100, 0)).toBe(0);
  });

  it("formats values for the interface with the expected precision", () => {
    expect(formatAdaptive(results.cube.dimensions.side)).toBe("6.93");
    expect(formatArea(results.cube.surfaceAreaCm2)).toBe("288.26 cm²");
    expect(formatLength(results.cylinder.dimensions.radius)).toBe("3.76 cm");
    expect(formatLength(results.cylinder.dimensions.height)).toBe("7.51 cm");
    expect(formatArea(results.cylinder.surfaceAreaCm2)).toBe("265.96 cm²");
    expect(formatLength(results.sphere.dimensions.radius)).toBe("4.30 cm");
    expect(formatArea(results.sphere.surfaceAreaCm2)).toBe("232.33 cm²");
    expect(formatVolumeCompact(REFERENCE_VOLUME)).toBe("333 cm³");
    expect(formatPercentDelta(14.471383)).toBe("+14.5%");
    expect(formatPercentDelta(0)).toBe("0.0%");
  });
});

describe("selection subsets and winners", () => {
  const results = optimizeAllShapes(REFERENCE_VOLUME);

  it("picks the cylinder when the sphere is not selected", () => {
    const comparison = buildComparison(results, ["cube", "cylinder"]);
    expect(comparison.winner.shape).toBe("cylinder");
    expect(comparison.ranking.map((entry) => entry.shape)).toEqual(["cylinder", "cube"]);
    expect(comparison.ranking[0].vsBestPercent).toBe(0);
    expect(comparison.ranking[1].vsBestPercent).toBeCloseTo(8.3852, 3);
    expect(comparison.chartOrder).toEqual(["cube", "cylinder"]);
  });

  it("handles a single selected shape without percentage noise", () => {
    const comparison = buildComparison(results, ["cube"]);
    expect(comparison.winner.shape).toBe("cube");
    expect(comparison.hasComparison).toBe(false);
    expect(comparison.ranking).toHaveLength(1);
    expect(comparison.ranking[0].vsBestPercent).toBe(0);
    expect(comparison.results).toHaveLength(1);
  });

  it("normalizes duplicates and preserves canonical order for result cards", () => {
    const comparison = buildComparison(results, ["sphere", "cube", "sphere"]);
    expect(comparison.selected).toEqual(["cube", "sphere"]);
    expect(comparison.results.map((result) => result.shape)).toEqual(["cube", "sphere"]);
    expect(comparison.ranking.map((entry) => entry.shape)).toEqual(["sphere", "cube"]);
  });

  it("rejects an empty selection", () => {
    expect(() => buildComparison(results, [])).toThrow(RangeError);
  });
});

describe("scale invariance and extremes", () => {
  it("sphere < cylinder < cube for very small and very large volumes", () => {
    for (const volume of [0.001, 0.5, 1, 27, 1e5, 1e9]) {
      const run = createOptimizationRun(volume, ALL_SHAPES);
      expect(run.results.sphere.surfaceAreaCm2).toBeLessThan(run.results.cylinder.surfaceAreaCm2);
      expect(run.results.cylinder.surfaceAreaCm2).toBeLessThan(run.results.cube.surfaceAreaCm2);
      expect(run.results.cube.dimensions.side).toBeGreaterThan(0);
      expect(run.results.cylinder.dimensions.radius).toBeGreaterThan(0);
      expect(run.results.sphere.dimensions.radius).toBeGreaterThan(0);
      expect(run.results.cube.volumeVerified).toBe(true);
      expect(run.results.cylinder.volumeVerified).toBe(true);
      expect(run.results.sphere.volumeVerified).toBe(true);
      expect(run.comparison.winner.shape).toBe("sphere");
    }
  });

  it("ratios between optimal surface areas are independent of the volume", () => {
    const runSmall = createOptimizationRun(0.001, ALL_SHAPES);
    const runLarge = createOptimizationRun(1e9, ALL_SHAPES);
    const ratio = (run: ReturnType<typeof createOptimizationRun>) =>
      run.results.cube.surfaceAreaCm2 / run.results.sphere.surfaceAreaCm2;

    expect(ratio(runSmall)).toBeCloseTo(ratio(runLarge), 9);
    // Exact ratio: 6 / (36π)^(1/3) ≈ 1.24070
    expect(ratio(runLarge)).toBeCloseTo(1.240701, 5);
  });

  it("supports volumes beyond the input bounds at engine level and rejects invalid input", () => {
    const huge = optimizeAllShapes(1e12);
    expect(huge.cube.volumeVerified).toBe(true);
    expect(() => optimizeAllShapes(0)).toThrow(RangeError);
    expect(() => createOptimizationRun(-5, ALL_SHAPES)).toThrow(RangeError);
  });

  it("engine version is exposed for saved payloads", () => {
    expect(createOptimizationRun(333, ALL_SHAPES).engineVersion).toBe("1.0.0");
  });
});
