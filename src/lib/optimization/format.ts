/**
 * Deterministic, dependency-free formatting helpers. Output is identical on the
 * server and in the browser (explicit en-US locale), avoiding hydration drift.
 */

const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(minimumFractionDigits: number, maximumFractionDigits: number): Intl.NumberFormat {
  const key = `${minimumFractionDigits}:${maximumFractionDigits}`;
  const cached = formatterCache.get(key);
  if (cached) return cached;

  const formatter = new Intl.NumberFormat("en-US", {
    minimumFractionDigits,
    maximumFractionDigits,
  });
  formatterCache.set(key, formatter);
  return formatter;
}

/** Fixed-decimal formatting with thousands separators. */
export function formatFixed(value: number, fractionDigits = 2): string {
  if (!Number.isFinite(value)) return "—";
  return getFormatter(fractionDigits, fractionDigits).format(value);
}

/**
 * Adaptive measurement formatting:
 *  - |v| ≥ 1      → 2 decimal places (e.g. 6.93, 288.26, 4.30)
 *  - 0.01 ≤ |v| < 1 → up to 4 significant digits (e.g. 0.0542)
 *  - tiny values  → up to 6 decimals, then scientific notation
 */
export function formatAdaptive(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const magnitude = Math.abs(value);
  if (magnitude === 0) return "0";

  if (magnitude >= 1) return getFormatter(2, 2).format(value);
  if (magnitude >= 0.01) return getFormatter(2, 4).format(value);
  if (magnitude >= 1e-6) return getFormatter(4, 6).format(value);
  return value.toExponential(3);
}

/** Compact measurement without forced trailing zeros, for equivalent-unit lines. */
export function formatFlexible(value: number, maxFractionDigits = 3): string {
  if (!Number.isFinite(value)) return "—";
  const magnitude = Math.abs(value);
  if (magnitude !== 0 && magnitude < 1e-6) return value.toExponential(3);
  return getFormatter(0, maxFractionDigits).format(value);
}

/** e.g. "6.93 cm" */
export function formatLength(value: number, unit = "cm"): string {
  return `${formatAdaptive(value)} ${unit}`;
}

/** e.g. "288.26 cm²" */
export function formatArea(value: number, unit = "cm²"): string {
  return `${formatAdaptive(value)} ${unit}`;
}

/** e.g. "333.00 cm³" */
export function formatVolumePrecise(value: number, unit = "cm³"): string {
  return `${formatAdaptive(value)} ${unit}`;
}

/** Compact volume for chips and summaries: 333 cm³, 0.333 L, 500 ml. */
export function formatVolumeCompact(value: number, unit = "cm³"): string {
  return `${formatFlexible(value, 3)} ${unit}`;
}

/** Always shows a sign for non-zero differences: "+14.5%". */
export function formatPercentDelta(value: number, fractionDigits = 1): string {
  if (!Number.isFinite(value)) return "—";
  const normalized = Math.abs(value) < 1e-9 ? 0 : value;
  const sign = normalized > 0 ? "+" : "";
  return `${sign}${normalized.toFixed(fractionDigits)}%`;
}

/** Unsigned percentage, e.g. "12.6%" */
export function formatPercent(value: number, fractionDigits = 1): string {
  if (!Number.isFinite(value)) return "—";
  return `${value.toFixed(fractionDigits)}%`;
}

/** Compact axis tick labels: 288, 1.2k, 4.8M, 2B. */
export function formatAxisValue(value: number): string {
  if (!Number.isFinite(value)) return "";
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${trimTrailingZeros(value / 1e9)}B`;
  if (abs >= 1e6) return `${trimTrailingZeros(value / 1e6)}M`;
  if (abs >= 1e4) return `${trimTrailingZeros(value / 1e3)}k`;
  if (abs >= 100) return getFormatter(0, 0).format(value);
  if (abs >= 1) return getFormatter(0, 1).format(value);
  return formatAdaptive(value);
}

function trimTrailingZeros(value: number): string {
  return value.toFixed(1).replace(/\.0$/, "");
}

/** Grouped integer for counts and bounds, e.g. 1,000,000,000. */
export function formatCount(value: number): string {
  return getFormatter(0, 0).format(value);
}
