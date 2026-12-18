import type { CylinderOptimizationResult } from "@/types/optimization";
import { PI } from "./constants";
import { assertPositiveFinite, relativeError, volumeMatches } from "./validation";

/** Volume of a closed cylinder: V = πr²h. */
export function closedCylinderVolume(radius: number, height: number): number {
  assertPositiveFinite(radius, "Radius");
  assertPositiveFinite(height, "Height");
  return PI * radius ** 2 * height;
}

/**
 * Total surface area of a CLOSED cylinder — two circular ends plus the lateral
 * surface: S = 2πr² + 2πrh. Omitting the caps would model an open can instead.
 */
export function closedCylinderSurfaceArea(radius: number, height: number): number {
  assertPositiveFinite(radius, "Radius");
  assertPositiveFinite(height, "Height");
  return 2 * PI * radius ** 2 + 2 * PI * radius * height;
}

/** S''(r) = 4π + 4V / r³ for S(r) = 2πr² + 2V/r. */
export function cylinderSecondDerivative(radius: number, volume: number): number {
  assertPositiveFinite(radius, "Radius");
  assertPositiveFinite(volume, "Volume");
  return 4 * PI + (4 * volume) / radius ** 3;
}

/**
 * Minimizes the total surface area of a closed cylinder with fixed volume V > 0.
 *
 * Volume constraint: V = πr²h  ⇒  h = V / (πr²).
 * Reduced objective: S(r) = 2πr² + 2V/r, r > 0.
 * First derivative:   S'(r) = 4πr − 2V/r² = 0  ⇒  r³ = V / (2π).
 * Critical point:     r = (V / (2π))^(1/3),  h = V/(πr²) = 2r.
 * Second derivative:  S''(r) = 4π + 4V/r³ > 0 for every r > 0, so S is strictly
 *                     convex and the unique critical point is the global minimum.
 *
 * Minimum surface area: S = 2πr² + 2πr(2r) = 6πr².
 */
export function optimizeClosedCylinder(volume: number): CylinderOptimizationResult {
  assertPositiveFinite(volume, "Volume");

  const radius = Math.cbrt(volume / (2 * PI));
  const height = volume / (PI * radius ** 2);
  const verified = closedCylinderVolume(radius, height);
  const surfaceArea = closedCylinderSurfaceArea(radius, height);
  const secondDerivative = cylinderSecondDerivative(radius, volume);

  return {
    shape: "cylinder",
    dimensions: { radius, height },
    surfaceAreaCm2: surfaceArea,
    requestedVolumeCm3: volume,
    verifiedVolumeCm3: verified,
    relativeVolumeError: relativeError(volume, verified),
    volumeVerified: volumeMatches(volume, verified),
    secondDerivative,
    status: "global-minimum-verified",
    statusLabel: "Global minimum verified",
  };
}

/** Closed-form minimum surface area of the optimal cylinder: (54π)^(1/3) V^(2/3). */
export function optimalCylinderSurfaceAreaFormula(volume: number): number {
  assertPositiveFinite(volume, "Volume");
  return Math.cbrt(54 * PI) * Math.cbrt(volume) ** 2;
}
