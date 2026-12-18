import { VOLUME_VERIFICATION_TOLERANCE } from "./constants";

/** Throws unless `value` is a finite, strictly positive number. */
export function assertPositiveFinite(
  value: number,
  label: string,
): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${label} must be a positive finite number.`);
  }
}

/**
 * Verifies that a computed geometry reproduces the requested volume within a
 * relative tolerance. Works for very small and very large positive volumes.
 */
export function volumeMatches(
  requestedVolume: number,
  calculatedVolume: number,
  relativeTolerance: number = VOLUME_VERIFICATION_TOLERANCE,
): boolean {
  if (
    !Number.isFinite(requestedVolume) ||
    !Number.isFinite(calculatedVolume) ||
    requestedVolume <= 0 ||
    calculatedVolume <= 0
  ) {
    return false;
  }
  return Math.abs(calculatedVolume - requestedVolume) / requestedVolume <= relativeTolerance;
}

export function relativeError(requested: number, calculated: number): number {
  return Math.abs(calculated - requested) / requested;
}
