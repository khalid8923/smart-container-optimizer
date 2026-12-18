"use client";

import {
  ArrowDown,
  CircleCheck,
  Minus,
  Orbit,
  Plus,
  Sigma,
  Sparkles,
} from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { LazyShapeCanvas } from "@/components/visualization/LazyShapeCanvas";
import { ShapeGlyph } from "@/components/ui/ShapeGlyph";
import { formatAdaptive, formatVolumeCompact } from "@/lib/optimization/format";
import { SHAPE_META } from "@/lib/optimization/shape-meta";
import { SHAPE_IDS } from "@/types/optimization";

export function Hero() {
  const {
    results,
    applied,
    heroZoom,
    zoomIn,
    zoomOut,
    resetZoom,
    scrollTo,
  } = useOptimization();
  const reducedMotion = usePrefersReducedMotion();

  const volumeLabel = formatVolumeCompact(applied.normalizedCm3);

  const legend = [
    {
      shape: "cube" as const,
      dim: `side ${formatAdaptive(results.cube.dimensions.side)} cm`,
    },
    {
      shape: "cylinder" as const,
      dim: `r ${formatAdaptive(results.cylinder.dimensions.radius)} · h ${formatAdaptive(results.cylinder.dimensions.height)} cm`,
    },
    {
      shape: "sphere" as const,
      dim: `r ${formatAdaptive(results.sphere.dimensions.radius)} cm`,
    },
  ];

  return (
    <section id="top" className="hero" aria-labelledby="hero-title">
      <div className="hero-backdrop" aria-hidden="true">
        <span className="hero-blob hero-blob--blue" />
        <span className="hero-blob hero-blob--pink" />
        <span className="hero-blob hero-blob--peach" />
        <span className="hero-dots" />
      </div>

      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="hero-eyebrow">
            <span className="hero-eyebrow-icon" aria-hidden="true">
              <Sparkles size={15} strokeWidth={2.2} />
            </span>
            Advanced calculus, made visual
          </p>

          <h1 id="hero-title" className="hero-title">
            Find the most <span className="hero-highlight">efficient shape.</span>
          </h1>

          <p className="hero-lede">
            For a fixed volume, which container uses the least material? Explore the
            calculus behind a cube, a closed cylinder, and a sphere — with live 3D models,
            real results, and every step shown.
          </p>

          <div className="hero-cta-row">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => scrollTo("optimizer")}
            >
              Start optimizing
              <ArrowDown size={18} strokeWidth={2.3} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => scrollTo("mathematics")}
            >
              <Sigma size={18} strokeWidth={2.2} aria-hidden="true" />
              See the mathematics
            </button>
          </div>

          <ul className="hero-points" aria-label="Project highlights">
            <li>
              <CircleCheck size={16} aria-hidden="true" />
              No account needed
            </li>
            <li>
              <CircleCheck size={16} aria-hidden="true" />
              Live 3D geometry
            </li>
            <li>
              <CircleCheck size={16} aria-hidden="true" />
              Step-by-step calculus
            </li>
          </ul>
        </div>

        <div className="hero-visual">
          <div className="hero-stage">
            <div className="hero-stage-top">
              <div className="stage-chip stage-chip--volume">
                <span className="stage-chip-label">Fixed volume</span>
                <strong className="stage-chip-value">V = {volumeLabel}</strong>
              </div>
              <span className="stage-chip stage-chip--live">
                <span className="live-dot" aria-hidden="true" />
                Live 3D
              </span>
            </div>

            <div className="hero-canvas">
              <LazyShapeCanvas
                variant="hero"
                volumeCm3={applied.normalizedCm3}
                heroZoom={heroZoom}
                reducedMotion={reducedMotion}
                label={`Interactive 3D scene comparing the optimal cube, closed cylinder, and sphere at a shared volume of ${volumeLabel}. Use the zoom buttons to resize the scene, and drag to rotate.`}
              />
            </div>

            <div className="hero-controls">
              <span className="drag-hint">
                <Orbit size={15} aria-hidden="true" />
                Drag to rotate
              </span>
              <div className="zoom-controls" role="group" aria-label="3D scene zoom">
                <button
                  type="button"
                  className="zoom-btn"
                  onClick={zoomOut}
                  disabled={heroZoom <= 0.8}
                  aria-label="Zoom out"
                >
                  <Minus size={17} strokeWidth={2.3} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="zoom-readout"
                  onClick={resetZoom}
                  aria-label={`Reset zoom. Current zoom is ${Math.round(heroZoom * 100)} percent.`}
                  title="Reset zoom"
                >
                  {Math.round(heroZoom * 100)}%
                </button>
                <button
                  type="button"
                  className="zoom-btn"
                  onClick={zoomIn}
                  disabled={heroZoom >= 1.3}
                  aria-label="Zoom in"
                >
                  <Plus size={17} strokeWidth={2.3} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="hero-legend">
              {legend.map((item) => {
                const meta = SHAPE_META[item.shape];
                return (
                  <div key={item.shape} className="legend-item">
                    <span className={`legend-swatch legend-swatch--${item.shape}`}>
                      <ShapeGlyph shape={item.shape} size={15} strokeWidth={2.2} />
                    </span>
                    <div className="legend-text">
                      <p className="legend-name">{meta.shortName}</p>
                      <p className="legend-dim">{item.dim}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="hero-footnote">
            All three models share the same volume, so their sizes reflect true relative
            dimensions at V = {volumeLabel}. Drag any model to inspect it from another angle.
          </p>
        </div>
      </div>

      <div className="container">
        <div className="hero-divider" aria-hidden="true">
          {SHAPE_IDS.map((shape) => (
            <span key={shape} className={`hero-divider-dot hero-divider-dot--${shape}`} />
          ))}
        </div>
      </div>
    </section>
  );
}
