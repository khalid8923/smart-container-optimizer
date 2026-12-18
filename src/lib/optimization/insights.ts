import { SHAPE_META } from "./shape-meta";
import { percentLessThan } from "./engine";
import {
  formatArea,
  formatPercent,
  formatVolumeCompact,
  formatVolumePrecise,
} from "./format";
import type {
  ComparisonSummary,
  OptimizationResultMap,
  ShapeId,
} from "@/types/optimization";

export interface ReductionInsight {
  shape: ShapeId;
  name: string;
  percentLess: number;
  percentLessLabel: string;
}

export interface ComparisonInsight {
  winnerShape: ShapeId;
  winnerName: string;
  winnerAreaLabel: string;
  volumeLabel: string;
  selectedCount: number;
  hasComparison: boolean;
  /** "The sphere has the lowest surface area among the selected shapes: 232.33 cm² at V = 333 cm³." */
  selectedSentence: string;
  /** "That is 12.6% less surface area than the closed cylinder and 19.4% less than the cube." */
  savingsSentence: string | null;
  /** One-paragraph conclusion for the comparison section. */
  summary: string;
  /** True when all three shapes are selected. */
  allThreeSelected: boolean;
  /** Always true: sphere < cylinder < cube for every V > 0 across the three shapes. */
  allThreeWinner: "sphere";
  /** Extra note when the sphere is absent from the current selection. */
  missingSphereNote: string | null;
  /** Shorter conclusion line used in result cards, copy text and reports. */
  reportConclusion: string;
}

function joinWithAnd(parts: string[]): string {
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

/**
 * Builds all human-readable conclusions from the computed comparison. No values
 * are stored here: every number is derived from the engine output.
 */
export function buildInsight(
  comparison: ComparisonSummary,
  normalizedVolumeCm3: number,
): ComparisonInsight {
  const { winner, bestSurfaceAreaCm2, ranking, hasComparison, selected } = comparison;
  const winnerMeta = SHAPE_META[winner.shape];
  const volumeLabel = formatVolumeCompact(normalizedVolumeCm3);
  const winnerAreaLabel = formatArea(bestSurfaceAreaCm2);
  const selectedCount = selected.length;
  const allThreeSelected = selectedCount === 3;

  const reductions: ReductionInsight[] = ranking.slice(1).map((entry) => {
    const meta = SHAPE_META[entry.shape];
    const percentLess = percentLessThan(bestSurfaceAreaCm2, entry.surfaceAreaCm2);
    return {
      shape: entry.shape,
      name: meta.name,
      percentLess,
      percentLessLabel: formatPercent(percentLess),
    };
  });

  const selectedSentence = hasComparison
    ? `The ${winnerMeta.proseName} has the lowest surface area among the selected shapes: ${winnerAreaLabel} at V = ${volumeLabel}.`
    : `Only the ${winnerMeta.proseName} is selected. Its minimum surface area is ${winnerAreaLabel} at V = ${volumeLabel}.`;

  let savingsSentence: string | null = null;
  if (reductions.length > 0) {
    const clauses = reductions.map(
      (item) => `${item.percentLessLabel} less than the ${SHAPE_META[item.shape].proseName}`,
    );
    savingsSentence = `That is ${joinWithAnd(clauses)}.`;
  }

  const missingSphereNote =
    !selected.includes("sphere") && hasComparison
      ? "The sphere is not in your current selection. Across all three shapes, the sphere has the smallest surface area for every positive volume."
      : null;

  const summaryParts = [selectedSentence];
  if (savingsSentence) summaryParts.push(savingsSentence);
  if (missingSphereNote) summaryParts.push(missingSphereNote);

  const reportConclusion = [selectedSentence, savingsSentence, missingSphereNote]
    .filter(Boolean)
    .join(" ");

  return {
    winnerShape: winner.shape,
    winnerName: winnerMeta.name,
    winnerAreaLabel,
    volumeLabel,
    selectedCount,
    hasComparison,
    selectedSentence,
    savingsSentence,
    summary: summaryParts.join(" "),
    allThreeSelected,
    allThreeWinner: "sphere",
    missingSphereNote,
    reportConclusion,
  };
}

/** Formatted verified-volume line, e.g. "333.00 cm³". */
export function verifiedVolumeLabel(volumeCm3: number): string {
  return formatVolumePrecise(volumeCm3);
}

/**
 * The formal conclusion used in the final section. It separates the direct
 * three-shape comparison from the general isoperimetric theorem.
 */
export function buildFinalConclusion(
  results: OptimizationResultMap,
  comparison: ComparisonSummary,
  normalizedVolumeCm3: number,
): {
  headline: string;
  selectedParagraph: string;
  fullModelParagraph: string;
  theoremParagraph: string;
} {
  const insight = buildInsight(comparison, normalizedVolumeCm3);
  const allThree = insight.allThreeSelected;

  const selectedParagraph = [insight.selectedSentence, insight.savingsSentence]
    .filter(Boolean)
    .join(" ");

  const sphereArea = formatArea(results.sphere.surfaceAreaCm2);
  const cylinderArea = formatArea(results.cylinder.surfaceAreaCm2);
  const cubeArea = formatArea(results.cube.surfaceAreaCm2);
  const fullModelParagraph =
    `Compare all three shapes at V = ${insight.volumeLabel}: the sphere needs ${sphereArea}, ` +
    `the closed cylinder ${cylinderArea}, and the cube ${cubeArea}. ` +
    "Since S_sphere(V) < S_cylinder(V) < S_cube(V) for every V > 0, the sphere is always the most efficient of the three.";

  const theoremParagraph =
    "This three-shape result follows from comparing explicit formulas. More broadly, the classical isoperimetric theorem states that the sphere uniquely minimizes surface area among all sufficiently regular closed surfaces enclosing a given volume. That theorem is a separate result — differentiating the sphere’s fixed-volume radius does not prove it, so this project cites it rather than claiming a proof.";

  const headline = allThree
    ? "The sphere is the most efficient of the three shapes."
    : insight.hasComparison
      ? `The ${insight.winnerName.toLowerCase()} leads your current selection.`
      : `The ${insight.winnerName} is selected — add a second shape to compare.`;

  return {
    headline,
    selectedParagraph,
    fullModelParagraph,
    theoremParagraph,
  };
}
