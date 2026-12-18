import { describe, expect, it } from "vitest";
import {
  cuboidSecondDerivatives,
  cuboidSurfaceArea,
  cuboidVolume,
  optimalCubeSurfaceAreaFormula,
  optimizeCuboid,
} from "./cuboid";
import {
  closedCylinderSurfaceArea,
  closedCylinderVolume,
  cylinderSecondDerivative,
  optimalCylinderSurfaceAreaFormula,
  optimizeClosedCylinder,
} from "./cylinder";
import {
  optimizeSphere,
  sphereSurfaceArea,
  sphereSurfaceAreaFromVolumeFormula,
  sphereVolume,
} from "./sphere";
import { assertPositiveFinite, volumeMatches } from "./validation";

const REFERENCE_VOLUME = 333;

describe("cuboid optimization", () => {
  it("returns x = y = z = V^(1/3) and the expected values for 333 cm³", () => {
    const result = optimizeCuboid(REFERENCE_VOLUME);

    expect(result.dimensions.side).toBeCloseTo(6.9313, 4);
    expect(result.dimensions.x).toBeCloseTo(6.9313007684, 9);
    expect(result.dimensions.y).toBe(result.dimensions.x);
    expect(result.dimensions.z).toBeCloseTo(result.dimensions.x, 12);
    expect(result.surfaceAreaCm2).toBeCloseTo(288.257582, 5);
    expect(result.surfaceAreaCm2).toBeCloseTo(288.26, 2);
    expect(result.verifiedVolumeCm3).toBeCloseTo(333, 10);
    expect(result.volumeVerified).toBe(true);
    expect(result.relativeVolumeError).toBeLessThan(1e-12);
  });

  it("keeps x = y = z for a range of volumes and matches S = 6V^(2/3)", () => {
    for (const volume of [0.001, 1, 64, 500, 1e6, 1e9]) {
      const result = optimizeCuboid(volume);
      expect(result.dimensions.x).toBeCloseTo(Math.cbrt(volume), 9);
      expect(result.dimensions.y).toBeCloseTo(result.dimensions.x, 9);
      expect(result.dimensions.z).toBeCloseTo(result.dimensions.x, 9);
      expect(result.dimensions.side).toBeGreaterThan(0);
      expect(result.surfaceAreaCm2).toBeCloseTo(6 * Math.cbrt(volume) ** 2, 6);
      expect(result.surfaceAreaCm2).toBeCloseTo(optimalCubeSurfaceAreaFormula(volume), 9);
      expect(result.volumeVerified).toBe(true);
    }
  });

  it("passes the second derivative test: D = 12 > 0 and S_xx = 4 > 0", () => {
    const result = optimizeCuboid(REFERENCE_VOLUME);
    const { sxx, syy, sxy, hessianDet, positiveDefinite } = result.secondDerivativeTest;

    expect(sxx).toBeCloseTo(4, 12);
    expect(syy).toBeCloseTo(4, 12);
    expect(sxy).toBe(2);
    expect(hessianDet).toBeCloseTo(12, 12);
    expect(hessianDet).toBeGreaterThan(0);
    expect(sxx).toBeGreaterThan(0);
    expect(positiveDefinite).toBe(true);
  });

  it("evaluates general second partial derivatives correctly", () => {
    const derivatives = cuboidSecondDerivatives(10, 2, 5);
    expect(derivatives.sxx).toBeCloseTo(4 * 10 / 8, 12);
    expect(derivatives.syy).toBeCloseTo(4 * 10 / 125, 12);
    expect(derivatives.sxy).toBe(2);
    expect(derivatives.hessianDet).toBeCloseTo(derivatives.sxx * derivatives.syy - 4, 12);
  });

  it("computes cuboid volume and surface area from first principles", () => {
    expect(cuboidVolume(2, 3, 4)).toBe(24);
    expect(cuboidSurfaceArea(2, 3, 4)).toBeCloseTo(52, 12);
    expect(cuboidSurfaceArea(1.5, 1.5, 1.5)).toBeCloseTo(13.5, 12);
  });

  it("beats a non-cubic cuboid with the same volume", () => {
    const volume = 1000;
    const cube = optimizeCuboid(volume);
    const slabArea = cuboidSurfaceArea(25, 4, 10); // V = 1000
    expect(cube.surfaceAreaCm2).toBeLessThan(slabArea);
  });
});

describe("closed cylinder optimization", () => {
  it("returns the expected radius, height, and area for 333 cm³", () => {
    const result = optimizeClosedCylinder(REFERENCE_VOLUME);

    expect(result.dimensions.radius).toBeCloseTo(3.7562525864, 9);
    expect(result.dimensions.radius).toBeCloseTo(3.76, 2);
    expect(result.dimensions.height).toBeCloseTo(7.5125051728, 9);
    expect(result.dimensions.height).toBeCloseTo(7.51, 2);
    expect(result.dimensions.height).toBeCloseTo(2 * result.dimensions.radius, 10);
    expect(result.surfaceAreaCm2).toBeCloseTo(265.9565556428, 8);
    expect(result.surfaceAreaCm2).toBeCloseTo(265.96, 2);
    expect(result.verifiedVolumeCm3).toBeCloseTo(333, 9);
    expect(result.volumeVerified).toBe(true);
  });

  it("satisfies h = 2r and S = 6πr² for every volume", () => {
    for (const volume of [0.001, 7, 333, 1e5, 1e9]) {
      const result = optimizeClosedCylinder(volume);
      const r = Math.cbrt(volume / (2 * Math.PI));
      expect(result.dimensions.radius).toBeCloseTo(r, 10);
      expect(result.dimensions.height).toBeCloseTo(2 * r, 9);
      expect(result.surfaceAreaCm2).toBeCloseTo(6 * Math.PI * r * r, 6);
      expect(result.surfaceAreaCm2).toBeCloseTo(optimalCylinderSurfaceAreaFormula(volume), 7);
      expect(result.volumeVerified).toBe(true);
    }
  });

  it("has S''(r) = 12π > 0 at the critical point", () => {
    const result = optimizeClosedCylinder(REFERENCE_VOLUME);
    expect(result.secondDerivative).toBeCloseTo(12 * Math.PI, 9);
    expect(result.secondDerivative).toBeGreaterThan(0);
    expect(result.status).toBe("global-minimum-verified");
  });

  it("includes both circular ends in the closed surface area", () => {
    // r = 1, h = 2: lateral area 4π plus two caps 2π = 6π.
    expect(closedCylinderSurfaceArea(1, 2)).toBeCloseTo(6 * Math.PI, 12);
    expect(closedCylinderVolume(1, 2)).toBeCloseTo(2 * Math.PI, 12);
    expect(cylinderSecondDerivative(1, 2 * Math.PI)).toBeCloseTo(12 * Math.PI, 12);
  });

  it("is strictly better than a tall thin closed can with the same volume", () => {
    const volume = 333;
    const optimum = optimizeClosedCylinder(volume);
    const tallRadius = 1;
    const tallHeight = volume / (Math.PI * tallRadius ** 2);
    expect(optimum.surfaceAreaCm2).toBeLessThan(
      closedCylinderSurfaceArea(tallRadius, tallHeight),
    );
  });
});

describe("sphere fixed-volume candidate", () => {
  it("returns the expected radius and surface area for 333 cm³", () => {
    const result = optimizeSphere(REFERENCE_VOLUME);

    expect(result.dimensions.radius).toBeCloseTo(4.2998358343, 9);
    expect(result.dimensions.radius).toBeCloseTo(4.30, 2);
    expect(result.surfaceAreaCm2).toBeCloseTo(232.3344514781, 8);
    expect(result.surfaceAreaCm2).toBeCloseTo(232.33, 2);
    expect(result.verifiedVolumeCm3).toBeCloseTo(333, 9);
    expect(result.volumeVerified).toBe(true);
    expect(result.status).toBe("fixed-volume-candidate");
  });

  it("satisfies r = (3V/(4π))^(1/3) and S = 4πr² across scales", () => {
    for (const volume of [0.001, 1, 333, 1e6, 1e9]) {
      const result = optimizeSphere(volume);
      const r = Math.cbrt((3 * volume) / (4 * Math.PI));
      expect(result.dimensions.radius).toBeCloseTo(r, 10);
      expect(result.surfaceAreaCm2).toBeCloseTo(4 * Math.PI * r * r, 6);
      expect(result.surfaceAreaCm2).toBeCloseTo(sphereSurfaceAreaFromVolumeFormula(volume), 7);
      expect(result.volumeVerified).toBe(true);
    }
  });

  it("computes volume and surface area from first principles", () => {
    expect(sphereVolume(3)).toBeCloseTo((4 / 3) * Math.PI * 27, 12);
    expect(sphereSurfaceArea(3)).toBeCloseTo(36 * Math.PI, 12);
  });

  it("has smaller surface area than the optimal cylinder and cube at 333 cm³", () => {
    const cube = optimizeCuboid(REFERENCE_VOLUME);
    const cylinder = optimizeClosedCylinder(REFERENCE_VOLUME);
    const sphere = optimizeSphere(REFERENCE_VOLUME);

    expect(sphere.surfaceAreaCm2).toBeLessThan(cylinder.surfaceAreaCm2);
    expect(cylinder.surfaceAreaCm2).toBeLessThan(cube.surfaceAreaCm2);
  });
});

describe("shared numerical guards", () => {
  it("rejects zero, negative, NaN, and infinite volumes", () => {
    for (const bad of [0, -1, -0.001, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() => optimizeCuboid(bad)).toThrow(RangeError);
      expect(() => optimizeClosedCylinder(bad)).toThrow(RangeError);
      expect(() => optimizeSphere(bad)).toThrow(RangeError);
      expect(() => assertPositiveFinite(bad, "Volume")).toThrow(RangeError);
    }
  });

  it("rejects non-positive dimensions in formula helpers", () => {
    expect(() => cuboidSurfaceArea(0, 1, 1)).toThrow(RangeError);
    expect(() => closedCylinderSurfaceArea(-1, 1)).toThrow(RangeError);
    expect(() => sphereVolume(0)).toThrow(RangeError);
    expect(() => sphereSurfaceArea(Number.NaN)).toThrow(RangeError);
  });

  it("verifies volumes with a relative tolerance that works across magnitudes", () => {
    expect(volumeMatches(333, 333.0000000001)).toBe(true);
    expect(volumeMatches(333, 334)).toBe(false);
    expect(volumeMatches(0.001, 0.0010000000000001)).toBe(true);
    expect(volumeMatches(1e9, 1e9 * (1 + 1e-10))).toBe(true);
    expect(volumeMatches(1e9, 1e9 * 1.01)).toBe(false);
    expect(volumeMatches(0, 0)).toBe(false);
    expect(volumeMatches(1, -1)).toBe(false);
  });
});
