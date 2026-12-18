"use client";

import { Check, Layers, Lock, Move3d } from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { LazyShapeCanvas } from "@/components/visualization/LazyShapeCanvas";
import { MathTex } from "@/components/ui/MathTex";
import { ShapeGlyph } from "@/components/ui/ShapeGlyph";
import { SHAPE_META } from "@/lib/optimization/shape-meta";
import { SHAPE_IDS, type ShapeId } from "@/types/optimization";

const SHAPE_DESCRIPTIONS: Record<ShapeId, string> = {
  cube: "Six equal square faces",
  cylinder: "Two circular caps + curved side",
  sphere: "One smooth closed surface",
};

export function ShapeSelector() {
  const {
    selectedShapes,
    toggleShape,
    selectAllShapes,
    applied,
    results,
  } = useOptimization();
  const reducedMotion = usePrefersReducedMotion();

  const allSelected = selectedShapes.length === SHAPE_IDS.length;

  return (
    <div
      className="shape-selector"
      role="group"
      aria-labelledby="shape-selector-title"
    >
      <div className="selector-head">
        <div>
          <h3 id="shape-selector-title" className="panel-title">
            Shapes to compare
          </h3>
          <p className="panel-subtitle">
            Select any combination — at least one shape stays active.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-soft btn-compare-all"
          onClick={selectAllShapes}
          disabled={allSelected}
        >
          {allSelected ? (
            <Check size={17} strokeWidth={2.3} aria-hidden="true" />
          ) : (
            <Layers size={17} strokeWidth={2.2} aria-hidden="true" />
          )}
          Compare all
        </button>
      </div>

      <div className="shape-grid" data-count={selectedShapes.length}>
        {SHAPE_IDS.map((shape) => {
          const meta = SHAPE_META[shape];
          const selected = selectedShapes.includes(shape);
          const locked = selected && selectedShapes.length === 1;
          const dimensionSummary =
            shape === "cube"
              ? `side ${results.cube.dimensions.side.toFixed(2)} centimetres`
              : shape === "cylinder"
                ? `radius ${results.cylinder.dimensions.radius.toFixed(2)} centimetres and height ${results.cylinder.dimensions.height.toFixed(2)} centimetres`
                : `radius ${results.sphere.dimensions.radius.toFixed(2)} centimetres`;
          const toggleLabel = selected
            ? locked
              ? `${meta.name} must stay selected while it is the only active shape`
              : `Remove ${meta.name} from the comparison`
            : `Add ${meta.name} to the comparison`;

          return (
            <article
              key={shape}
              className={`shape-card shape-card--${shape} ${selected ? "is-selected" : "is-unselected"} ${locked ? "is-locked" : ""}`.trim()}
              data-shape={shape}
            >
              <button
                type="button"
                className="shape-card-toggle"
                aria-pressed={selected}
                aria-disabled={locked || undefined}
                aria-label={toggleLabel}
                title={locked ? "At least one shape must stay selected" : toggleLabel}
                onClick={() => toggleShape(shape)}
              >
                <span className="sr-only">{toggleLabel}</span>
              </button>

              <div className="shape-card-top">
                {locked ? (
                  <span className="shape-lock-chip">
                    <Lock size={12} strokeWidth={2.3} aria-hidden="true" />
                    Required
                  </span>
                ) : (
                  <span className="shape-select-label">{selected ? "Comparing" : "Include"}</span>
                )}
                <span className={`shape-check ${selected ? "is-checked" : ""}`.trim()} aria-hidden="true">
                  {selected ? <Check size={15} strokeWidth={2.8} /> : null}
                </span>
              </div>

              <div className="shape-card-visual">
                <LazyShapeCanvas
                  variant="card"
                  shape={shape}
                  volumeCm3={applied.normalizedCm3}
                  reducedMotion={reducedMotion}
                  label={`${selected ? "Selected" : "Not selected"} 3D model of the optimal ${meta.proseName}: ${dimensionSummary} at ${applied.normalizedCm3} cubic centimetres.`}
                />
              </div>

              <div className="shape-card-body">
                <div className="shape-card-title-row">
                  <span className={`shape-chip shape-chip--${shape}`} aria-hidden="true">
                    <ShapeGlyph shape={shape} size={15} strokeWidth={2.2} />
                  </span>
                  <h4 className="shape-card-title">{meta.name}</h4>
                </div>
                <p className="shape-card-desc">{SHAPE_DESCRIPTIONS[shape]}</p>
                <div className="shape-formula">
                  <span className="shape-formula-label">Volume</span>
                  <MathTex tex={meta.volumeFormulaTex} />
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="selector-footer">
        <div className="selector-count">
          <span className="count-dots" aria-hidden="true">
            {SHAPE_IDS.map((shape) => (
              <span
                key={shape}
                className={`count-dot count-dot--${shape} ${selectedShapes.includes(shape) ? "is-on" : ""}`.trim()}
              />
            ))}
          </span>
          <p>
            <strong>
              {selectedShapes.length} of {SHAPE_IDS.length}
            </strong>{" "}
            shapes selected
          </p>
        </div>
        <p className="selector-tip">
          <Move3d size={15} aria-hidden="true" />
          Drag a model to rotate · click a card to toggle
        </p>
      </div>
    </div>
  );
}
