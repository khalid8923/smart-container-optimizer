"use client";

import {
  ArrowDown,
  CircleCheck,
  RotateCcw,
  Scale,
  Shapes,
  Sigma,
  Trophy,
} from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";
import { MathTex } from "@/components/ui/MathTex";
import {
  formatArea,
  formatPercentDelta,
} from "@/lib/optimization/format";
import { SHAPE_META } from "@/lib/optimization/shape-meta";

export function ConclusionSection() {
  const { finalConclusion, comparison, results, insight, scrollTo } = useOptimization();

  const cubeArea = formatArea(results.cube.surfaceAreaCm2);
  const cylinderArea = formatArea(results.cylinder.surfaceAreaCm2);
  const sphereArea = formatArea(results.sphere.surfaceAreaCm2);

  const cubeVsBest = comparison.ranking.find((entry) => entry.shape === "cube");
  const cylinderVsBest = comparison.ranking.find((entry) => entry.shape === "cylinder");

  return (
    <section
      id="conclusion"
      className="section conclusion-section"
      aria-labelledby="conclusion-heading"
    >
      <div className="container">
        <div className="conclusion-panel">
          <div className="conclusion-glow conclusion-glow--pink" aria-hidden="true" />
          <div className="conclusion-glow conclusion-glow--blue" aria-hidden="true" />

          <div className="conclusion-intro">
            <p className="eyebrow">05 · Final conclusion</p>
            <h2 id="conclusion-heading" className="section-title conclusion-title">
              {finalConclusion.headline}
            </h2>
            <p className="conclusion-lead">{finalConclusion.selectedParagraph}</p>

            <div className="conclusion-badges">
              <span className="conclusion-badge conclusion-badge--pink">
                <Trophy size={15} strokeWidth={2.2} aria-hidden="true" />
                Best of three: Sphere
              </span>
              <span className="conclusion-badge conclusion-badge--blue">
                <Sigma size={15} strokeWidth={2.2} aria-hidden="true" />
                The ranking holds for every V &gt; 0
              </span>
            </div>

            {!insight.allThreeSelected ? (
              <p className="conclusion-selection-note">
                {insight.missingSphereNote ??
                  "Only one shape is active right now. Select another shape in the optimizer to turn this into a head-to-head comparison."}
              </p>
            ) : null}

            <div className="conclusion-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => scrollTo("optimizer")}
              >
                <RotateCcw size={17} strokeWidth={2.2} aria-hidden="true" />
                Try another volume
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => scrollTo("mathematics")}
              >
                Review the derivations
                <ArrowDown size={17} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="scope-grid">
            <article className="scope-card scope-card--restricted">
              <div className="scope-head">
                <span className="scope-icon scope-icon--blue" aria-hidden="true">
                  <Shapes size={20} strokeWidth={2.1} />
                </span>
                <div>
                  <p className="scope-kicker">What this project proves</p>
                  <h3 className="scope-title">Restricted three-shape comparison</h3>
                </div>
              </div>

              <p className="scope-text">
                At V = {insight.volumeLabel}, the three optimal candidates require{" "}
                <strong>{sphereArea}</strong> for the sphere,{" "}
                <strong>{cylinderArea}</strong> for the closed cylinder, and{" "}
                <strong>{cubeArea}</strong> for the cube.
              </p>

              <ul className="scope-list">
                <li>
                  <CircleCheck size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>
                    <strong>Cube:</strong> Hessian test passed and AM–GM confirms the global
                    minimum among rectangular boxes.
                  </span>
                </li>
                <li>
                  <CircleCheck size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>
                    <strong>Closed cylinder:</strong>{" "}
                    <MathTex tex="S''(r) = 12\pi > 0" /> with both caps included, so the
                    critical point is the global minimum for closed cylinders.
                  </span>
                </li>
                <li>
                  <CircleCheck size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>
                    <strong>Sphere:</strong> explicit formulas give{" "}
                    <MathTex tex="S_{\text{sphere}} < S_{\text{cyl}} < S_{\text{cube}}" />{" "}
                    for every V &gt; 0
                    {cylinderVsBest && cubeVsBest
                      ? ` — the gap is +${formatPercentDelta(cylinderVsBest.vsBestPercent).replace(/^\+/, "")} for the cylinder and +${formatPercentDelta(cubeVsBest.vsBestPercent).replace(/^\+/, "")} for the cube at this volume.`
                      : "."}
                  </span>
                </li>
              </ul>

              <p className="scope-current">
                Current selection:{" "}
                <strong>
                  {comparison.selected.map((shape) => SHAPE_META[shape].name).join(", ")}
                </strong>
                {comparison.hasComparison
                  ? ` · winner: ${SHAPE_META[comparison.winner.shape].name}`
                  : " · add another shape to compare"}
              </p>
            </article>

            <article className="scope-card scope-card--general">
              <div className="scope-head">
                <span className="scope-icon scope-icon--peach" aria-hidden="true">
                  <Scale size={20} strokeWidth={2.1} />
                </span>
                <div>
                  <p className="scope-kicker">What is cited, not proved here</p>
                  <h3 className="scope-title">The general isoperimetric theorem</h3>
                </div>
              </div>

              <p className="scope-text">{finalConclusion.theoremParagraph}</p>

              <div className="theorem-box">
                <p className="theorem-box-label">Classical isoperimetric inequality</p>
                <div
                  className="equation-scroll"
                  role="group"
                  aria-label="Classical isoperimetric inequality"
                  tabIndex={0}
                >
                  <MathTex
                    tex="S^3 \ge 36\pi V^2 \quad \text{for every closed surface in } \mathbb{R}^3"
                    display
                  />
                </div>
                <p className="theorem-box-note">
                  Equality holds only for the sphere. In this project that broader statement
                  is background context — the calculator compares three shape families.
                </p>
              </div>

              <p className="scope-footnote">
                <CircleCheck size={15} strokeWidth={2.2} aria-hidden="true" />
                Distinguishing the restricted comparison from the general theorem keeps the
                mathematical claim precise.
              </p>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
