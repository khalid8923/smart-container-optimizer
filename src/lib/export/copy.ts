import { SHAPE_META } from "@/lib/optimization/shape-meta";
import { buildFinalConclusion } from "@/lib/optimization/insights";
import {
  formatArea,
  formatLength,
  formatPercentDelta,
  formatVolumeCompact,
  formatVolumePrecise,
} from "@/lib/optimization/format";
import type { ReportData } from "./report-data";
import type { ShapeOptimizationResult } from "@/types/optimization";

/** Human-readable optimal dimensions for copy, print and PDF output. */
export function formatDimensionsPlain(result: ShapeOptimizationResult): string {
  switch (result.shape) {
    case "cube":
      return `x = y = z = ${formatLength(result.dimensions.side)}`;
    case "cylinder":
      return `r = ${formatLength(result.dimensions.radius)}, h = ${formatLength(result.dimensions.height)}`;
    case "sphere":
      return `r = ${formatLength(result.dimensions.radius)}`;
  }
}

/** Compact dimension line for result cards, e.g. "r = 3.76 cm  ·  h = 7.51 cm". */
export function formatDimensionsCompact(result: ShapeOptimizationResult): string {
  switch (result.shape) {
    case "cube":
      return `x = y = z = ${formatLength(result.dimensions.side)}`;
    case "cylinder":
      return `r = ${formatLength(result.dimensions.radius)} · h = ${formatLength(result.dimensions.height)}`;
    case "sphere":
      return `r = ${formatLength(result.dimensions.radius)}`;
  }
}

/** Plain-text results summary used by the "Copy results" action. */
export function buildCopyText(data: ReportData): string {
  const { run } = data;
  const { comparison, results, volumeCm3 } = run;
  const finalConclusion = buildFinalConclusion(results, comparison, volumeCm3);

  const lines: string[] = [
    "SMART CONTAINER OPTIMIZER — Results",
    "Advanced Calculus Project · Surface-area optimization under fixed volume",
    "",
    `Input volume: ${formatVolumeCompact(data.inputValue, formatUnitWord(data))}`,
    `Normalized volume: ${formatVolumeCompact(volumeCm3)}`,
    `Shapes compared: ${comparison.results.map((r) => SHAPE_META[r.shape].name).join(", ")}`,
    "",
    "RANKED RESULTS",
  ];

  comparison.ranking.forEach((entry, index) => {
    const result = results[entry.shape];
    const meta = SHAPE_META[entry.shape];
    const delta = entry.isWinner
      ? "BEST CHOICE"
      : `${formatPercentDelta(entry.vsBestPercent)} vs best`;
    lines.push(
      `${index + 1}. ${meta.name} — ${delta}`,
      `   Optimal dimensions: ${formatDimensionsPlain(result)}`,
      `   Surface area: ${formatArea(result.surfaceAreaCm2)}`,
      `   Verified volume: ${formatVolumePrecise(result.verifiedVolumeCm3)}`,
      `   Status: ${result.statusLabel}`,
    );
  });

  lines.push(
    "",
    "CONCLUSION",
    finalConclusion.selectedParagraph,
    finalConclusion.fullModelParagraph,
    "",
    "SCOPE NOTE",
    "The sphere wins the direct three-shape comparison. Its optimality among all closed surfaces is the separate classical isoperimetric theorem, not a consequence of differentiating its fixed-volume radius.",
    "",
    "Generated locally by Smart Container Optimizer (no account required).",
  );

  return lines.join("\n");
}

function formatUnitWord(data: ReportData): string {
  if (data.inputUnit === "l") return "liters";
  if (data.inputUnit === "ml") return "ml";
  return "cm³";
}
