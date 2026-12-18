import type { CuboidOptimizationResult } from "@/types/optimization";
import { assertPositiveFinite, relativeError, volumeMatches } from "./validation";

/** Volume of a rectangular cuboid: V = xyz. */
export function cuboidVolume(x: number, y: number, z: number): number {
  assertPositiveFinite(x, "Edge x");
  assertPositiveFinite(y, "Edge y");
  assertPositiveFinite(z, "Edge z");
  return x * y * z;
}

/** Total surface area of a rectangular cuboid: S = 2(xy + xz + yz). */
export function cuboidSurfaceArea(x: number, y: number, z: number): number {
  assertPositiveFinite(x, "Edge x");
  assertPositiveFinite(y, "Edge y");
  assertPositiveFinite(z, "Edge z");
  return 2 * (x * y + x * z + y * z);
}

/**
 * Accessible second partial derivatives of the reduced objective
 *   S(x, y) = 2(xy + V/x + V/y)
 * evaluated at the stationary point x = y = V^(1/3).
 */
export function cuboidSecondDerivatives(volume: number, x: number, y: number) {
  assertPositiveFinite(volume, "Volume");
  assertPositiveFinite(x, "Edge x");
  assertPositiveFinite(y, "Edge y");

  const sxx = (4 * volume) / x ** 3;
  const syy = (4 * volume) / y ** 3;
  const sxy = 2;
  const hessianDet = sxx * syy - sxy ** 2;

  return {
    sxx,
    syy,
    sxy,
    hessianDet,
    // Sylvester's criterion for a 2×2 symmetric matrix.
    positiveDefinite: sxx > 0 && hessianDet > 0,
  };
}

/**
 * Minimizes the surface area of a rectangular cuboid with fixed volume V > 0.
 *
 * Reduced objective: S(x, y) = 2(xy + V/x + V/y), x > 0, y > 0.
 * Critical point:    S_x = 2(y − V/x²) = 0 and S_y = 2(x − V/y²) = 0
 *                    ⇒ x³ = y³ = V, hence x = y = z = V^(1/3).
 * Hessian test:      S_xx = 4V/x³ = 4, S_yy = 4V/y³ = 4, S_xy = 2,
 *                    D = 16 − 4 = 12 > 0 and S_xx = 4 > 0 ⇒ local minimum.
 *
 * The stationary point is unique in the positive quadrant, S → ∞ at the
 * boundary, and AM–GM (S ≥ 6V^(2/3) with equality iff x = y = z) confirms it
 * is the global minimum. The optimal rectangular cuboid is therefore a cube.
 */
export function optimizeCuboid(volume: number): CuboidOptimizationResult {
  assertPositiveFinite(volume, "Volume");

  const side = Math.cbrt(volume);
  const x = side;
  const y = side;
  const z = volume / (x * y); // equals side analytically; kept explicit for verification.
  const verified = cuboidVolume(x, y, z);
  const surfaceArea = cuboidSurfaceArea(x, y, z);
  const secondDerivativeTest = cuboidSecondDerivatives(volume, x, y);

  return {
    shape: "cube",
    dimensions: { x, y, z, side },
    surfaceAreaCm2: surfaceArea,
    requestedVolumeCm3: volume,
    verifiedVolumeCm3: verified,
    relativeVolumeError: relativeError(volume, verified),
    volumeVerified: volumeMatches(volume, verified),
    secondDerivativeTest,
    status: "local-minimum-verified",
    statusLabel: "Local minimum verified",
  };
}

/** Closed-form surface area of the optimal cube: S = 6V^(2/3). */
export function optimalCubeSurfaceAreaFormula(volume: number): number {
  assertPositiveFinite(volume, "Volume");
  return 6 * Math.cbrt(volume) ** 2;
}
