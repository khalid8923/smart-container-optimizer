import { z } from "zod";
import { MAX_VOLUME_CM3, MIN_VOLUME_CM3 } from "@/lib/math/constants";
import { normalizeToCm3, VOLUME_UNITS } from "@/lib/math/units";
import { formatFlexible } from "@/lib/optimization/format";
import { VOLUME_UNIT_IDS, type VolumeUnit } from "@/types/optimization";

/** Zod schema for the unit selector. */
export const volumeUnitSchema = z.enum(VOLUME_UNIT_IDS);

/** Decimal or scientific notation; deliberately locale-neutral (dot decimals). */
const NUMERIC_PATTERN = /^[+-]?(?:(?:\d+(?:\.\d*)?)|(?:\.\d+))(?:[eE][+-]?\d+)?$/;

const volumeFormSchema = z.object({
  rawValue: z.string(),
  unit: volumeUnitSchema,
});

export type VolumeValidationErrorCode =
  | "empty"
  | "format"
  | "non-positive"
  | "too-small"
  | "too-large"
  | "invalid-unit";

export interface VolumeValidationError {
  code: VolumeValidationErrorCode;
  message: string;
}

export type VolumeValidationResult =
  | {
      ok: true;
      /** Value as typed, in the selected unit. */
      value: number;
      unit: VolumeUnit;
      /** Normalized value used by the optimization engine. */
      normalizedCm3: number;
    }
  | {
      ok: false;
      error: VolumeValidationError;
    };

function fail(code: VolumeValidationErrorCode, message: string): VolumeValidationResult {
  return { ok: false, error: { code, message } };
}

/** Human-readable allowed input domain for the currently selected unit. */
export function getVolumeBounds(unit: VolumeUnit): { min: number; max: number; label: string } {
  const meta = VOLUME_UNITS[unit];
  return {
    min: meta.minValue,
    max: meta.maxValue,
    label: `${formatFlexible(meta.minValue, 6)}–${formatFlexible(meta.maxValue, 0)} ${meta.label}`,
  };
}

/**
 * Validates and normalizes raw user input.
 *
 * Rules:
 *  - unit must be cm³, ml, or liters (Zod enum);
 *  - numeric value may use decimal or scientific notation, with a dot decimal;
 *  - value must be finite and strictly positive;
 *  - normalized volume must lie in [0.001, 1_000_000_000] cm³.
 * Results for the previous valid volume stay visible while an input is invalid.
 */
export function validateVolumeInput(rawValue: string, unitInput: string): VolumeValidationResult {
  const parsedForm = volumeFormSchema.safeParse({ rawValue, unit: unitInput });
  if (!parsedForm.success) {
    return fail("invalid-unit", "Choose a valid unit: cm³, ml, or liters.");
  }

  const { unit } = parsedForm.data;
  const trimmed = rawValue.trim();

  if (trimmed.length === 0) {
    return fail("empty", "Enter a volume to calculate.");
  }

  if (/[,\u066C\u060C]/.test(trimmed) && NUMERIC_PATTERN.test(trimmed.replace(/[,\u066C\u060C]/g, "."))) {
    return fail("format", "Use a dot for decimals instead of a comma (for example 333.5).");
  }

  if (!NUMERIC_PATTERN.test(trimmed)) {
    return fail("format", "Enter a valid number, such as 333 or 1.5.");
  }

  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return fail("too-large", "That number is too large to process. Try a smaller volume.");
  }

  if (value <= 0) {
    return fail("non-positive", "Volume must be greater than 0.");
  }

  const normalizedCm3 = normalizeToCm3(value, unit);

  if (normalizedCm3 < MIN_VOLUME_CM3) {
    return fail(
      "too-small",
      `Volume is too small. The minimum is ${formatFlexible(MIN_VOLUME_CM3 / VOLUME_UNITS[unit].toCm3, 6)} ${VOLUME_UNITS[unit].label} (0.001 cm³).`,
    );
  }

  if (normalizedCm3 > MAX_VOLUME_CM3) {
    return fail(
      "too-large",
      `Volume is too large. The maximum is ${formatFlexible(MAX_VOLUME_CM3 / VOLUME_UNITS[unit].toCm3, 0)} ${VOLUME_UNITS[unit].label} (1,000,000,000 cm³).`,
    );
  }

  return { ok: true, value, unit, normalizedCm3 };
}
