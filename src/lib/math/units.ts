import type { VolumeUnit } from "@/types/optimization";
import { MAX_VOLUME_CM3, MIN_VOLUME_CM3 } from "./constants";

export interface VolumeUnitMeta {
  id: VolumeUnit;
  /** Short selector label. */
  label: string;
  /** Full name for helper text and reports. */
  name: string;
  /** Cubic centimetres per one unit of this unit. */
  toCm3: number;
  /** Minimum raw input value in this unit. */
  minValue: number;
  /** Maximum raw input value in this unit. */
  maxValue: number;
}

/**
 * Unit definitions. 1 ml = 1 cm³ and 1 liter = 1000 cm³, so every calculation
 * is normalized to cm³ and every surface area is reported in cm².
 */
export const VOLUME_UNITS: Record<VolumeUnit, VolumeUnitMeta> = {
  cm3: {
    id: "cm3",
    label: "cm³",
    name: "cubic centimetres",
    toCm3: 1,
    minValue: MIN_VOLUME_CM3,
    maxValue: MAX_VOLUME_CM3,
  },
  ml: {
    id: "ml",
    label: "ml",
    name: "millilitres",
    toCm3: 1,
    minValue: MIN_VOLUME_CM3,
    maxValue: MAX_VOLUME_CM3,
  },
  l: {
    id: "l",
    label: "liters",
    name: "litres",
    toCm3: 1000,
    minValue: MIN_VOLUME_CM3 / 1000,
    maxValue: MAX_VOLUME_CM3 / 1000,
  },
};

export const VOLUME_UNIT_OPTIONS: VolumeUnitMeta[] = [
  VOLUME_UNITS.cm3,
  VOLUME_UNITS.ml,
  VOLUME_UNITS.l,
];

/** Converts an input value in the selected unit into cubic centimetres. */
export function normalizeToCm3(value: number, unit: VolumeUnit): number {
  return value * VOLUME_UNITS[unit].toCm3;
}

/** Converts a volume in cubic centimetres back into the requested unit. */
export function convertFromCm3(volumeCm3: number, unit: VolumeUnit): number {
  return volumeCm3 / VOLUME_UNITS[unit].toCm3;
}
