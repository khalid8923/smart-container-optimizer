import { createOptimizationRun } from "@/lib/optimization/engine";
import type {
  OptimizationRun,
  ShapeId,
  VolumeUnit,
} from "@/types/optimization";
import { VOLUME_UNITS } from "@/lib/math/units";

export interface ReportData {
  /** Numeric value as entered by the user, in `inputUnit`. */
  inputValue: number;
  inputUnit: VolumeUnit;
  /** Always in cm³. */
  normalizedVolumeCm3: number;
  selectedShapes: ShapeId[];
  run: OptimizationRun;
  /** ISO timestamp; set only when producing a downloadable artifact. */
  generatedAt?: string;
}

export function createReportData(args: {
  inputValue: number;
  inputUnit: VolumeUnit;
  normalizedVolumeCm3: number;
  selectedShapes: ShapeId[];
  generatedAt?: string;
}): ReportData {
  const run = createOptimizationRun(args.normalizedVolumeCm3, args.selectedShapes);
  return {
    inputValue: args.inputValue,
    inputUnit: args.inputUnit,
    normalizedVolumeCm3: args.normalizedVolumeCm3,
    selectedShapes: run.comparison.selected,
    run,
    generatedAt: args.generatedAt,
  };
}

/** e.g. "333 cm³", "0.333 liters" */
export function formatInputVolume(data: ReportData): string {
  const meta = VOLUME_UNITS[data.inputUnit];
  const value = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 6,
  }).format(data.inputValue);
  return `${value} ${meta.label}`;
}

export function buildReportFilename(data: ReportData): string {
  const unitSlug = data.inputUnit === "l" ? "l" : data.inputUnit === "ml" ? "ml" : "cm3";
  const valueSlug = String(data.inputValue).replace(/[^0-9a-zA-Z.-]/g, "_").slice(0, 24) || "volume";
  return `smart-container-optimizer-${valueSlug}${unitSlug}.pdf`;
}
