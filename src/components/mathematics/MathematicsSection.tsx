"use client";

import {
  BookOpen,
  Box,
  Calculator,
  ChevronDown,
  Circle,
  CircleCheck,
  Cylinder,
  Layers,
  type LucideIcon,
} from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { MathTex } from "@/components/ui/MathTex";
import {
  DERIVATION_CONTENT,
  DERIVATION_ORDER,
} from "@/lib/optimization/derivations";
import { formatAdaptive, formatVolumeCompact } from "@/lib/optimization/format";
import type { DerivationId, OptimizationResultMap } from "@/types/optimization";

const DERIVATION_ICONS: Record<DerivationId, LucideIcon> = {
  cube: Box,
  cylinder: Cylinder,
  sphere: Circle,
  comparison: Layers,
};

const SETUP_POINTS = [
  "Rectangular box → cube",
  "Closed cylinder → height = diameter",
  "Sphere → fixed-volume candidate",
  "All three → factor out V^(2/3)",
];

function texNumber(value: number): string {
  const formatted = formatAdaptive(value);
  if (formatted.includes("e")) {
    const [mantissa, exponent] = formatted.split("e");
    return `${mantissa.replace(/,/g, "{,}")} \\times 10^{${Number(exponent)}}`;
  }
  return formatted.replace(/,/g, "{,}");
}

function buildCheckpointLines(
  id: DerivationId,
  results: OptimizationResultMap,
): string[] {
  const cm = "\\text{ cm}";
  const cm2 = "\\text{ cm}^2";

  if (id === "cube") {
    const r = results.cube;
    return [
      `a = V^{1/3} = ${texNumber(r.dimensions.side)}${cm}`,
      `S_{\\min} = 6a^2 = ${texNumber(r.surfaceAreaCm2)}${cm2}`,
    ];
  }
  if (id === "cylinder") {
    const r = results.cylinder;
    return [
      `r = \\left(\\frac{V}{2\\pi}\\right)^{1/3} = ${texNumber(r.dimensions.radius)}${cm}`,
      `h = 2r = ${texNumber(r.dimensions.height)}${cm}`,
      `S_{\\min} = 6\\pi r^2 = ${texNumber(r.surfaceAreaCm2)}${cm2}`,
    ];
  }
  if (id === "sphere") {
    const r = results.sphere;
    return [
      `r = \\left(\\frac{3V}{4\\pi}\\right)^{1/3} = ${texNumber(r.dimensions.radius)}${cm}`,
      `S = 4\\pi r^2 = ${texNumber(r.surfaceAreaCm2)}${cm2}`,
    ];
  }
  return [
    `S_{\\text{sphere}} = ${texNumber(results.sphere.surfaceAreaCm2)}${cm2}`,
    `S_{\\text{cyl}} = ${texNumber(results.cylinder.surfaceAreaCm2)}${cm2}`,
    `S_{\\text{cube}} = ${texNumber(results.cube.surfaceAreaCm2)}${cm2}`,
  ];
}

export function MathematicsSection() {
  const { openDerivations, toggleDerivation, results, applied, comparison } =
    useOptimization();
  const volumeLabel = formatVolumeCompact(applied.normalizedCm3);

  const checkpointLinesFor = (id: DerivationId): string[] => {
    if (id !== "comparison") {
      return buildCheckpointLines(id, results);
    }
    // Comparison checkpoint keeps the ordering visible for the active selection
    // while also reporting the full three-shape values.
    const lines = buildCheckpointLines("comparison", results);
    if (comparison.hasComparison) {
      const texLabels: Record<"cube" | "cylinder" | "sphere", string> = {
        cube: "S_{\\text{cube}}",
        cylinder: "S_{\\text{cyl}}",
        sphere: "S_{\\text{sphere}}",
      };
      const ordered = [...comparison.results].sort(
        (a, b) => a.surfaceAreaCm2 - b.surfaceAreaCm2,
      );
      // One comparison per row so the chain stays legible on narrow phones.
      const cm2 = "\\text{ cm}^2";
      const activeOrdering = ordered
        .map((result, index) => {
          const prefix = index === 0 ? "" : "< ";
          const unit = index === ordered.length - 1 ? cm2 : "";
          return `${prefix}${texLabels[result.shape]} = ${texNumber(result.surfaceAreaCm2)}${unit}`;
        })
        .join(" \\\\ &");
      lines.push(
        `\\begin{aligned} &\\text{Your selection: } \\\\ &${activeOrdering} \\end{aligned}`,
      );
    }
    return lines;
  };

  return (
    <section
      id="mathematics"
      className="section math-section"
      aria-labelledby="mathematics-heading"
    >
      <div className="container">
        <SectionHeading
          eyebrow="04 · Mathematics"
          titleId="mathematics-heading"
          title={
            <>
              The calculus <span className="title-accent">behind the answer.</span>
            </>
          }
          description="Open any derivation to see the constraint, the objective, the critical point, and the test that confirms a minimum. Every step is general in V — expand a panel to substitute your current volume."
        />

        <div className="math-layout">
          <section className="math-aside" aria-labelledby="math-setup-title">
            <div className="math-aside-card">
              <div className="math-aside-heading">
                <span className="panel-icon panel-icon--peach" aria-hidden="true">
                  <BookOpen size={19} strokeWidth={2.1} />
                </span>
                <div>
                  <p className="eyebrow eyebrow--flush">The setup</p>
                  <h3 id="math-setup-title" className="math-aside-title">
                    One constraint. One objective.
                  </h3>
                </div>
              </div>

              <p className="math-aside-text">
                Each container must enclose the same fixed volume{" "}
                <MathTex tex="V > 0" />. We minimize the total surface area{" "}
                <MathTex tex="S" /> — the material needed to build it.
              </p>

              <div className="math-setup-equation">
                <MathTex
                  tex="\min\; S \quad \text{subject to} \quad V = V_0 > 0"
                  display
                />
              </div>

              <ul className="math-setup-list">
                {SETUP_POINTS.map((point) => (
                  <li key={point}>
                    <CircleCheck size={16} strokeWidth={2.2} aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="math-scope-note">
                <strong>Why V is kept symbolic</strong>
                <p>
                  The derivation steps never depend on a particular number. The highlighted
                  line inside each open panel simply substitutes{" "}
                  <strong>V = {volumeLabel}</strong> to connect the proof to your results.
                </p>
              </div>
            </div>
          </section>

          <div className="derivation-list">
            {DERIVATION_ORDER.map((id, index) => {
              const content = DERIVATION_CONTENT[id];
              const Icon = DERIVATION_ICONS[id];
              const isOpen = Boolean(openDerivations[id]);
              const panelId = `derivation-panel-${id}`;
              const triggerId = `derivation-trigger-${id}`;
              const checkpointLines = isOpen ? checkpointLinesFor(id) : [];

              return (
                <article
                  key={id}
                  className={`derivation-card derivation-card--${id} ${isOpen ? "is-open" : ""}`.trim()}
                >
                  <h3 className="derivation-heading">
                    <button
                      type="button"
                      id={triggerId}
                      className="derivation-trigger"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleDerivation(id)}
                    >
                      <span
                        className={`derivation-badge derivation-badge--${id}`}
                        aria-hidden="true"
                      >
                        <Icon size={20} strokeWidth={2.1} />
                      </span>
                      <span className="derivation-trigger-text">
                        <span className="derivation-kicker">
                          {id === "comparison"
                            ? "Side-by-side proof"
                            : `Derivation ${content.badge} · Step ${index + 1} of 4`}
                        </span>
                        <span className="derivation-title">{content.title}</span>
                        <span className="derivation-summary">{content.summary}</span>
                      </span>
                      <span className="derivation-chevron" aria-hidden="true">
                        <ChevronDown size={20} strokeWidth={2.2} />
                      </span>
                    </button>
                  </h3>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    hidden={!isOpen}
                    className="derivation-panel"
                  >
                    {isOpen ? (
                      <div className="derivation-body">
                        <ol className="derivation-steps">
                          {content.steps.map((step, stepIndex) =>
                            step.kind === "paragraph" ? (
                              <li key={stepIndex} className="derivation-step derivation-step--text">
                                <p>{step.text}</p>
                              </li>
                            ) : (
                              <li
                                key={stepIndex}
                                className="derivation-step derivation-step--equation"
                              >
                                <div className="equation-scroll">
                                  <MathTex tex={step.tex} display />
                                </div>
                              </li>
                            ),
                          )}
                        </ol>

                        <div className="derivation-checkpoint">
                          <span className="checkpoint-icon" aria-hidden="true">
                            <Calculator size={18} strokeWidth={2.1} />
                          </span>
                          <div className="checkpoint-content">
                            <p className="checkpoint-label">
                              At your current volume · V = {volumeLabel}
                            </p>
                            <div className="checkpoint-lines">
                              {checkpointLines.map((line, lineIndex) => (
                                <div key={lineIndex} className="equation-scroll">
                                  <MathTex tex={line} display />
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
