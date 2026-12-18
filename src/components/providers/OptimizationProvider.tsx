"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  SHAPE_IDS,
  type DerivationId,
  type ShapeId,
  type VolumeUnit,
} from "@/types/optimization";
import { DEFAULT_VOLUME_CM3 } from "@/lib/math/constants";
import { convertFromCm3, VOLUME_UNITS } from "@/lib/math/units";
import { validateVolumeInput, type VolumeValidationResult } from "@/lib/validation/volume";
import {
  buildComparison,
  createOptimizationRun,
  optimizeAllShapes,
} from "@/lib/optimization/engine";
import {
  buildFinalConclusion,
  buildInsight,
  type ComparisonInsight,
} from "@/lib/optimization/insights";
import { createReportData, type ReportData } from "@/lib/export/report-data";
import { formatVolumeCompact } from "@/lib/optimization/format";
import { scrollToSection } from "@/lib/ui/scroll";
import type {
  ComparisonSummary,
  OptimizationResultMap,
  ShapeOptimizationResult,
} from "@/types/optimization";

export type { DerivationId };

export interface AppliedInput {
  inputValue: number;
  unit: VolumeUnit;
  normalizedCm3: number;
}

export interface ToastMessage {
  id: number;
  message: string;
  tone: "success" | "info" | "error";
}

export interface OptimizationContextValue {
  rawInput: string;
  unit: VolumeUnit;
  validation: VolumeValidationResult;
  isShowingLastValid: boolean;
  /** Last accepted input; always drives every calculation on the page. */
  applied: AppliedInput;
  results: OptimizationResultMap;
  selectedShapes: ShapeId[];
  comparison: ComparisonSummary;
  insight: ComparisonInsight;
  finalConclusion: ReturnType<typeof buildFinalConclusion>;
  reportData: ReportData;
  heroZoom: number;
  openDerivations: Partial<Record<DerivationId, boolean>>;
  focusSignal: number;
  toast: ToastMessage | null;
  setRawInput: (value: string) => void;
  setUnit: (unit: VolumeUnit) => void;
  calculate: () => void;
  reset: () => void;
  toggleShape: (shape: ShapeId) => void;
  selectAllShapes: () => void;
  toggleDerivation: (id: DerivationId) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  requestInputFocus: () => void;
  scrollTo: (id: string) => void;
  pushToast: (message: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: () => void;
  getResult: (shape: ShapeId) => ShapeOptimizationResult;
}

const OptimizationContext = createContext<OptimizationContextValue | null>(null);

const ALL_SHAPES: ShapeId[] = [...SHAPE_IDS];
const ZOOM_MIN = 0.8;
const ZOOM_MAX = 1.3;
const ZOOM_STEP = 0.1;

function toInputString(value: number): string {
  if (!Number.isFinite(value)) return "";
  const rounded = Number(value.toPrecision(10));
  if (rounded !== 0 && (Math.abs(rounded) < 1e-6 || Math.abs(rounded) >= 1e12)) {
    return rounded.toExponential();
  }
  return String(rounded);
}

function initialApplied(): AppliedInput {
  return {
    inputValue: DEFAULT_VOLUME_CM3,
    unit: "cm3",
    normalizedCm3: DEFAULT_VOLUME_CM3,
  };
}

function formatAppliedLabel(applied: AppliedInput): string {
  const converted = convertFromCm3(applied.normalizedCm3, applied.unit);
  const displayValue =
    Math.abs(converted - applied.inputValue) < 1e-9 ? applied.inputValue : converted;
  return formatVolumeCompact(displayValue, VOLUME_UNITS[applied.unit].label);
}

export function OptimizationProvider({ children }: { children: ReactNode }) {
  const [rawInput, setRawInputState] = useState(String(DEFAULT_VOLUME_CM3));
  const [unit, setUnitState] = useState<VolumeUnit>("cm3");
  const [applied, setApplied] = useState<AppliedInput>(initialApplied);
  const [selectedShapes, setSelectedShapes] = useState<ShapeId[]>(ALL_SHAPES);
  const [heroZoom, setHeroZoom] = useState(1);
  const [openDerivations, setOpenDerivations] = useState<
    Partial<Record<DerivationId, boolean>>
  >({});
  const [focusSignal, setFocusSignal] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastIdRef = useRef(0);

  const validation = useMemo(() => validateVolumeInput(rawInput, unit), [rawInput, unit]);
  const isShowingLastValid = !validation.ok;

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastMessage["tone"] = "success") => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastIdRef.current += 1;
      setToast({ id: toastIdRef.current, message, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 3800);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const setRawInput = useCallback(
    (value: string) => {
      setRawInputState(value);
      const next = validateVolumeInput(value, unit);
      if (next.ok) {
        setApplied({
          inputValue: next.value,
          unit: next.unit,
          normalizedCm3: next.normalizedCm3,
        });
      }
    },
    [unit],
  );

  const setUnit = useCallback(
    (nextUnit: VolumeUnit) => {
      if (nextUnit === unit) return;

      const current = validateVolumeInput(rawInput, unit);
      setUnitState(nextUnit);

      if (current.ok) {
        // Preserve the physical volume: 333 cm³ → 0.333 liters, 1 liter → 1000 cm³.
        const converted = convertFromCm3(current.normalizedCm3, nextUnit);
        const nextRaw = toInputString(converted);
        setRawInputState(nextRaw);
        const reparsed = validateVolumeInput(nextRaw, nextUnit);
        if (reparsed.ok) {
          setApplied({
            inputValue: reparsed.value,
            unit: nextUnit,
            normalizedCm3: reparsed.normalizedCm3,
          });
        } else {
          setApplied({
            inputValue: Number(nextRaw),
            unit: nextUnit,
            normalizedCm3: current.normalizedCm3,
          });
        }
      } else {
        // The draft was invalid; keep the last valid physical volume unless the
        // same draft becomes valid in the newly chosen unit.
        const next = validateVolumeInput(rawInput, nextUnit);
        if (next.ok) {
          setApplied({
            inputValue: next.value,
            unit: nextUnit,
            normalizedCm3: next.normalizedCm3,
          });
        }
      }
    },
    [rawInput, unit],
  );

  const results = useMemo(
    () => optimizeAllShapes(applied.normalizedCm3),
    [applied.normalizedCm3],
  );

  const comparison = useMemo(
    () => buildComparison(results, selectedShapes),
    [results, selectedShapes],
  );

  const insight = useMemo(
    () => buildInsight(comparison, applied.normalizedCm3),
    [comparison, applied.normalizedCm3],
  );

  const finalConclusion = useMemo(
    () => buildFinalConclusion(results, comparison, applied.normalizedCm3),
    [results, comparison, applied.normalizedCm3],
  );

  const reportData = useMemo(
    () =>
      createReportData({
        inputValue: applied.inputValue,
        inputUnit: applied.unit,
        normalizedVolumeCm3: applied.normalizedCm3,
        selectedShapes,
      }),
    [applied, selectedShapes],
  );

  const calculate = useCallback(() => {
    if (!validation.ok) {
      setFocusSignal((n) => n + 1);
      pushToast("Check the volume value before calculating.", "error");
      return;
    }
    setApplied({
      inputValue: validation.value,
      unit: validation.unit,
      normalizedCm3: validation.normalizedCm3,
    });
    scrollToSection("results");
    // Move keyboard / screen-reader focus to the results without interrupting
    // the smooth scroll animation.
    window.setTimeout(() => {
      const heading = document.getElementById("results-heading");
      heading?.focus({ preventScroll: true });
    }, 450);
  }, [pushToast, validation]);

  const reset = useCallback(() => {
    setRawInputState(String(DEFAULT_VOLUME_CM3));
    setUnitState("cm3");
    setApplied(initialApplied());
    setSelectedShapes(ALL_SHAPES);
    setHeroZoom(1);
    setOpenDerivations({});
    pushToast("Reset to 333 cm³ with all three shapes selected.", "success");
  }, [pushToast]);

  const toggleShape = useCallback(
    (shape: ShapeId) => {
      if (selectedShapes.includes(shape)) {
        if (selectedShapes.length === 1) {
          pushToast("Keep at least one shape selected to run the comparison.", "info");
          return;
        }
        setSelectedShapes(selectedShapes.filter((id) => id !== shape));
        return;
      }
      setSelectedShapes(SHAPE_IDS.filter((id) => id === shape || selectedShapes.includes(id)));
    },
    [pushToast, selectedShapes],
  );

  const selectAllShapes = useCallback(() => {
    if (selectedShapes.length === SHAPE_IDS.length) return;
    setSelectedShapes(ALL_SHAPES);
    pushToast("All three shapes selected for comparison.", "success");
  }, [pushToast, selectedShapes.length]);

  const toggleDerivation = useCallback((id: DerivationId) => {
    setOpenDerivations((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const zoomIn = useCallback(() => {
    setHeroZoom((z) => Math.min(ZOOM_MAX, Number((z + ZOOM_STEP).toFixed(2))));
  }, []);

  const zoomOut = useCallback(() => {
    setHeroZoom((z) => Math.max(ZOOM_MIN, Number((z - ZOOM_STEP).toFixed(2))));
  }, []);

  const resetZoom = useCallback(() => setHeroZoom(1), []);

  const requestInputFocus = useCallback(() => {
    setFocusSignal((n) => n + 1);
  }, []);

  const scrollTo = useCallback((id: string) => {
    scrollToSection(id);
  }, []);

  const getResult = useCallback(
    (shape: ShapeId): ShapeOptimizationResult => results[shape],
    [results],
  );

  const value = useMemo<OptimizationContextValue>(
    () => ({
      rawInput,
      unit,
      validation,
      isShowingLastValid,
      applied,
      results,
      selectedShapes,
      comparison,
      insight,
      finalConclusion,
      reportData,
      heroZoom,
      openDerivations,
      focusSignal,
      toast,
      setRawInput,
      setUnit,
      calculate,
      reset,
      toggleShape,
      selectAllShapes,
      toggleDerivation,
      zoomIn,
      zoomOut,
      resetZoom,
      requestInputFocus,
      scrollTo,
      pushToast,
      dismissToast,
      getResult,
    }),
    [
      rawInput,
      unit,
      validation,
      isShowingLastValid,
      applied,
      results,
      selectedShapes,
      comparison,
      insight,
      finalConclusion,
      reportData,
      heroZoom,
      openDerivations,
      focusSignal,
      toast,
      setRawInput,
      setUnit,
      calculate,
      reset,
      toggleShape,
      selectAllShapes,
      toggleDerivation,
      zoomIn,
      zoomOut,
      resetZoom,
      requestInputFocus,
      scrollTo,
      pushToast,
      dismissToast,
      getResult,
    ],
  );

  return (
    <OptimizationContext.Provider value={value}>{children}</OptimizationContext.Provider>
  );
}

export function useOptimization(): OptimizationContextValue {
  const context = useContext(OptimizationContext);
  if (!context) {
    throw new Error("useOptimization must be used inside an OptimizationProvider.");
  }
  return context;
}

export { formatAppliedLabel };
export { createOptimizationRun };
