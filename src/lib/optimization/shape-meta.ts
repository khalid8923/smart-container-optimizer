import type { ShapeId } from "@/types/optimization";

export interface ShapeMeta {
  id: ShapeId;
  /** Full display name used on cards and reports. */
  name: string;
  /** Compact name for axes and tight spaces. */
  shortName: string;
  /** Lower-case name for running prose ("the closed cylinder"). */
  proseName: string;
  /** Volume constraint shown on the shape cards. */
  volumeFormulaTex: string;
  /** Unicode version used inside the PDF report. */
  volumeFormulaPlain: string;
}

export const SHAPE_META: Record<ShapeId, ShapeMeta> = {
  cube: {
    id: "cube",
    name: "Cube",
    shortName: "Cube",
    proseName: "cube",
    volumeFormulaTex: "V = a^{3}",
    volumeFormulaPlain: "V = a³",
  },
  cylinder: {
    id: "cylinder",
    name: "Closed Cylinder",
    shortName: "Cylinder",
    proseName: "closed cylinder",
    volumeFormulaTex: "V = \\pi r^{2} h",
    volumeFormulaPlain: "V = πr²h",
  },
  sphere: {
    id: "sphere",
    name: "Sphere",
    shortName: "Sphere",
    proseName: "sphere",
    volumeFormulaTex: "V = \\tfrac{4}{3}\\pi r^{3}",
    volumeFormulaPlain: "V = (4/3)πr³",
  },
};

/**
 * Surface-area constants in S(V) = k · V^(2/3):
 *   cube     → 6
 *   cylinder → (54π)^(1/3)
 *   sphere   → (36π)^(1/3)
 */
export const SURFACE_AREA_CONSTANTS: Record<ShapeId, number> = {
  cube: 6,
  cylinder: Math.cbrt(54 * Math.PI),
  sphere: Math.cbrt(36 * Math.PI),
};
