/**
 * Shared mathematical and input-domain constants.
 *
 * Volumes are always normalized to cubic centimetres before optimization.
 * The supported input domain is [0.001, 1_000_000_000] cm³: small enough to
 * stay numerically well-conditioned and large enough to cover real containers
 * from a cubic millimetre up to a 1,000 m³ tank.
 */

export const PI = Math.PI;

export const MIN_VOLUME_CM3 = 0.001;
export const MAX_VOLUME_CM3 = 1_000_000_000;
export const DEFAULT_VOLUME_CM3 = 333;

/** Relative tolerance used to verify that a computed geometry holds V. */
export const VOLUME_VERIFICATION_TOLERANCE = 1e-9;

export const ENGINE_VERSION = "1.0.0";
