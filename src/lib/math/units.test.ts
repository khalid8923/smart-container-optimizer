import { describe, expect, it } from "vitest";
import {
  convertFromCm3,
  normalizeToCm3,
  VOLUME_UNITS,
} from "./units";
import { getVolumeBounds, validateVolumeInput } from "@/lib/validation/volume";
import { formatAxisValue, formatFlexible } from "@/lib/optimization/format";

describe("volume unit conversion", () => {
  it("defines 1 cm³ = 1 ml and 1 liter = 1000 cm³", () => {
    expect(VOLUME_UNITS.cm3.toCm3).toBe(1);
    expect(VOLUME_UNITS.ml.toCm3).toBe(1);
    expect(VOLUME_UNITS.l.toCm3).toBe(1000);
  });

  it("normalizes cm³, ml, and liters into cm³", () => {
    expect(normalizeToCm3(333, "cm3")).toBe(333);
    expect(normalizeToCm3(333, "ml")).toBe(333);
    expect(normalizeToCm3(0.333, "l")).toBeCloseTo(333, 10);
    expect(normalizeToCm3(1, "l")).toBe(1000);
    expect(normalizeToCm3(2.5, "l")).toBe(2500);
  });

  it("converts back from cm³ without losing the unit", () => {
    expect(convertFromCm3(333, "cm3")).toBe(333);
    expect(convertFromCm3(333, "ml")).toBe(333);
    expect(convertFromCm3(333, "l")).toBeCloseTo(0.333, 12);
    expect(convertFromCm3(1000, "l")).toBe(1);
  });

  it("keeps rounding errors tiny across random values", () => {
    for (const value of [0.001, 0.333, 1, 7.5, 333, 1000000]) {
      for (const unit of ["cm3", "ml", "l"] as const) {
        expect(convertFromCm3(normalizeToCm3(value, unit), unit)).toBeCloseTo(value, 9);
      }
    }
  });
});

describe("volume input validation (Zod-backed)", () => {
  it("accepts the default 333 cm³, 333 ml, and 0.333 liters as the same volume", () => {
    const cm3 = validateVolumeInput("333", "cm3");
    const ml = validateVolumeInput("333", "ml");
    const liters = validateVolumeInput("0.333", "l");

    expect(cm3.ok && ml.ok && liters.ok).toBe(true);
    if (cm3.ok && ml.ok && liters.ok) {
      expect(cm3.normalizedCm3).toBe(333);
      expect(ml.normalizedCm3).toBe(333);
      expect(liters.normalizedCm3).toBeCloseTo(333, 10);
    }
  });

  it("accepts decimals, whitespace, signs, and scientific notation", () => {
    const decimal = validateVolumeInput("  12.5 ", "cm3");
    expect(decimal.ok && decimal.normalizedCm3).toBe(12.5);

    const scientific = validateVolumeInput("1e3", "ml");
    expect(scientific.ok && scientific.normalizedCm3).toBe(1000);

    const leadingDot = validateVolumeInput(".5", "l");
    expect(leadingDot.ok && leadingDot.normalizedCm3).toBe(500);

    const plus = validateVolumeInput("+2", "l");
    expect(plus.ok && plus.normalizedCm3).toBe(2000);
  });

  it("rejects empty input", () => {
    const result = validateVolumeInput("   ", "cm3");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("empty");
      expect(result.error.message).toMatch(/Enter a volume/i);
    }
  });

  it("rejects zero and negative volumes", () => {
    for (const raw of ["0", "-0", "-5", "-333.5", "0.0"]) {
      const result = validateVolumeInput(raw, "cm3");
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("non-positive");
    }
  });

  it("rejects non-numeric and malformed input with helpful messages", () => {
    const text = validateVolumeInput("abc", "cm3");
    expect(text.ok).toBe(false);
    if (!text.ok) {
      expect(text.error.code).toBe("format");
      expect(text.error.message).toMatch(/valid number/i);
    }

    const comma = validateVolumeInput("333,5", "cm3");
    expect(comma.ok).toBe(false);
    if (!comma.ok) {
      expect(comma.error.code).toBe("format");
      expect(comma.error.message).toMatch(/dot for decimals/i);
    }

    for (const raw of ["12abc", "1.2.3", "--5", "1e", "NaN", "Infinity"]) {
      const result = validateVolumeInput(raw, "cm3");
      expect(result.ok).toBe(false);
    }
  });

  it("enforces the minimum boundary (0.001 cm³) across units", () => {
    expect(validateVolumeInput("0.001", "cm3").ok).toBe(true);
    expect(validateVolumeInput("0.001", "ml").ok).toBe(true);
    expect(validateVolumeInput("0.000001", "l").ok).toBe(true);

    const below = validateVolumeInput("0.0009", "cm3");
    expect(below.ok).toBe(false);
    if (!below.ok) {
      expect(below.error.code).toBe("too-small");
      expect(below.error.message).toContain("0.001 cm³");
    }

    const belowLiters = validateVolumeInput("0.0000005", "l");
    expect(belowLiters.ok).toBe(false);
    if (!belowLiters.ok) expect(belowLiters.error.code).toBe("too-small");
  });

  it("enforces the maximum boundary (1,000,000,000 cm³) across units", () => {
    expect(validateVolumeInput("1000000000", "cm3").ok).toBe(true);
    expect(validateVolumeInput("1000000000", "ml").ok).toBe(true);
    expect(validateVolumeInput("1000000", "l").ok).toBe(true);

    const tooBig = validateVolumeInput("1000000001", "cm3");
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) {
      expect(tooBig.error.code).toBe("too-large");
      expect(tooBig.error.message).toContain("1,000,000,000 cm³");
    }

    const tooBigLiters = validateVolumeInput("1000000.1", "l");
    expect(tooBigLiters.ok).toBe(false);
    if (!tooBigLiters.ok) expect(tooBigLiters.error.code).toBe("too-large");

    const overflow = validateVolumeInput("1e999", "cm3");
    expect(overflow.ok).toBe(false);
  });

  it("rejects an invalid unit", () => {
    const result = validateVolumeInput("333", "gallons");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("invalid-unit");
  });

  it("reports unit-specific input bounds", () => {
    expect(getVolumeBounds("cm3")).toMatchObject({ min: 0.001, max: 1_000_000_000, label: "0.001–1,000,000,000 cm³" });
    expect(getVolumeBounds("l")).toMatchObject({ min: 0.000001, max: 1_000_000, label: "0.000001–1,000,000 liters" });
  });
});

describe("format helpers for extreme magnitudes", () => {
  it("formats very small and very large values without throwing or returning NaN", () => {
    expect(formatFlexible(0.0005, 6)).toBe("0.0005");
    expect(formatFlexible(333.5, 3)).toBe("333.5");
    expect(formatAxisValue(288.257)).toBe("288");
    expect(formatAxisValue(1000)).toBe("1,000");
    expect(formatAxisValue(25000)).toBe("25k");
    expect(formatAxisValue(4_800_000)).toBe("4.8M");
    expect(formatAxisValue(2_000_000_000)).toBe("2B");
    expect(formatAxisValue(Number.NaN)).toBe("");
  });
});
