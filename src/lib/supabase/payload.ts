import { SHAPE_META } from "@/lib/optimization/shape-meta";
import type { ReportData } from "@/lib/export/report-data";
import type { ShapeId, VolumeUnit } from "@/types/optimization";

/**
 * Insert payload for public.optimization_runs.
 *
 * Deliberately omits `id`, `created_at`, and `engine_version`: those are filled
 * by database defaults and are not part of the anonymous column-level INSERT
 * grant. The browser never asks for the inserted row back.
 */
export interface OptimizationRunInsert {
  input_volume: number;
  volume_unit: VolumeUnit;
  normalized_volume_cm3: number;
  selected_shapes: ShapeId[];
  winning_shape: ShapeId;
  calculated_results: {
    engineVersion: string;
    volumeCm3: number;
    comparedShapes: ShapeId[];
    ranking: Array<{
      rank: number;
      shape: ShapeId;
      name: string;
      surfaceAreaCm2: number;
      vsBestPercent: number;
      isWinner: boolean;
    }>;
    shapes: Array<{
      shape: ShapeId;
      name: string;
      dimensions: Record<string, number>;
      surfaceAreaCm2: number;
      verifiedVolumeCm3: number;
      volumeVerified: boolean;
      relativeVolumeError: number;
      status: string;
      statusLabel: string;
      vsBestPercent: number;
    }>;
    insight: string;
  };
}

export function buildRunInsertPayload(data: ReportData): OptimizationRunInsert {
  const { comparison, volumeCm3, engineVersion } = data.run;

  const rankingByShape = new Map(comparison.ranking.map((entry) => [entry.shape, entry]));

  return {
    input_volume: data.inputValue,
    volume_unit: data.inputUnit,
    normalized_volume_cm3: data.normalizedVolumeCm3,
    selected_shapes: [...comparison.selected],
    winning_shape: comparison.winner.shape,
    calculated_results: {
      engineVersion,
      volumeCm3,
      comparedShapes: [...comparison.selected],
      ranking: comparison.ranking.map((entry) => ({
        rank: entry.rank,
        shape: entry.shape,
        name: SHAPE_META[entry.shape].name,
        surfaceAreaCm2: entry.surfaceAreaCm2,
        vsBestPercent: entry.vsBestPercent,
        isWinner: entry.isWinner,
      })),
      shapes: comparison.results.map((result) => ({
        shape: result.shape,
        name: SHAPE_META[result.shape].name,
        dimensions: { ...result.dimensions },
        surfaceAreaCm2: result.surfaceAreaCm2,
        verifiedVolumeCm3: result.verifiedVolumeCm3,
        volumeVerified: result.volumeVerified,
        relativeVolumeError: result.relativeVolumeError,
        status: result.status,
        statusLabel: result.statusLabel,
        vsBestPercent: rankingByShape.get(result.shape)?.vsBestPercent ?? 0,
      })),
      insight: comparison.hasComparison
        ? `${SHAPE_META[comparison.winner.shape].name} has the lowest surface area among the ${comparison.selected.length} selected shapes.`
        : `Only ${SHAPE_META[comparison.winner.shape].name} was selected.`,
    },
  };
}
