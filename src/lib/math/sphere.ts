import type { SphereOptimizationResult } from "@/types/optimization";
import { PI } from "./constants";
import { assertPositiveFinite, relativeError, volumeMatches } from "./validation";

/** Volume of a sphere: V = (4/3)πr³. */
export function sphereVolume(radius: number): number {
  assertPositiveFinite(radius, "Radius");
  return (4 / 3) * PI * radius ** 3;
}

/** Surface area of a sphere: S = 4πr². */
export function sphereSurfaceArea(radius: number): number {
  assertPositiveFinite(radius, "Radius");
  return 4 * PI * radius ** 2;
}

/**
 * Fixed-volume sphere candidate.
 *
 * Unlike the cuboid and cylinder, a sphere has no free shape parameter once V
 * is fixed: V = (4/3)πr³ determines the single positive radius
 *   r = (3V / (4π))^(1/3).
 * Differentiating this radius formula is NOT a minimization proof over shapes.
 * The sphere is included as a fixed-volume candidate; the direct comparison
 * S_sphere = (36π)^(1/3) V^(2/3) < S_cylinder = (54π)^(1/3) V^(2/3) < 6V^(2/3)
 * shows it beats the other two candidates for every V > 0. Its optimality among
 * ALL closed surfaces is the separate classical isoperimetric theorem.
 */
export function optimizeSphere(volume: number): SphereOptimizationResult {
  assertPositiveFinite(volume, "Volume");

  const radius = Math.cbrt((3 * volume) / (4 * PI));
  const verified = sphereVolume(radius);
  const surfaceArea = sphereSurfaceArea(radius);

  return {
    shape: "sphere",
    dimensions: { radius },
    surfaceAreaCm2: surfaceArea,
    requestedVolumeCm3: volume,
    verifiedVolumeCm3: verified,
    relativeVolumeError: relativeError(volume, verified),
    volumeVerified: volumeMatches(volume, verified),
    status: "fixed-volume-candidate",
    statusLabel: "Fixed-volume candidate",
  };
}

/** Fixed-volume sphere surface area: S = (36π)^(1/3) V^(2/3). */
export function sphereSurfaceAreaFromVolumeFormula(volume: number): number {
  assertPositiveFinite(volume, "Volume");
  return Math.cbrt(36 * PI) * Math.cbrt(volume) ** 2;
}
