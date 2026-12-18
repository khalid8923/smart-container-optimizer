import { describe, expect, it } from "vitest";
import { buildComparison, createOptimizationRun, optimizeAllShapes } from "./engine";
import { buildFinalConclusion, buildInsight, verifiedVolumeLabel } from "./insights";
import type { ShapeId } from "@/types/optimization";

const ALL: ShapeId[] = ["cube", "cylinder", "sphere"];

describe("buildInsight — all three shapes selected", () => {
  const results = optimizeAllShapes(333);
  const comparison = buildComparison(results, ALL);
  const insight = buildInsight(comparison, 333);

  it("identifies the sphere and quotes computed reference values", () => {
    expect(insight.winnerShape).toBe("sphere");
    expect(insight.winnerName).toBe("Sphere");
    expect(insight.winnerAreaLabel).toBe("232.33 cm²");
    expect(insight.volumeLabel).toBe("333 cm³");
    expect(insight.selectedCount).toBe(3);
    expect(insight.hasComparison).toBe(true);
    expect(insight.allThreeSelected).toBe(true);
    expect(insight.allThreeWinner).toBe("sphere");
  });

  it("builds the selected sentence and savings sentence from engine output", () => {
    expect(insight.selectedSentence).toBe(
      "The sphere has the lowest surface area among the selected shapes: 232.33 cm² at V = 333 cm³.",
    );
    expect(insight.savingsSentence).toBe(
      "That is 12.6% less than the closed cylinder and 19.4% less than the cube.",
    );
    expect(insight.summary).toBe(`${insight.selectedSentence} ${insight.savingsSentence}`);
    expect(insight.reportConclusion).toBe(insight.summary);
    expect(insight.missingSphereNote).toBeNull();
  });

  it("scales the narrative with the volume without hardcoding 333", () => {
    const doubled = optimizeAllShapes(2664);
    const doubledComparison = buildComparison(doubled, ALL);
    const doubledInsight = buildInsight(doubledComparison, 2664);
    expect(doubledInsight.volumeLabel).toBe("2,664 cm³");
    expect(doubledInsight.selectedSentence).toContain("V = 2,664 cm³");
    expect(doubledInsight.savingsSentence).toBe(insight.savingsSentence);
    // Surface areas scale by 8^(2/3) = 4 when the volume is multiplied by 8.
    expect(doubledInsight.winnerAreaLabel).toBe("929.34 cm²");
  });
});

describe("buildInsight — partial selections", () => {
  const results = optimizeAllShapes(333);

  it("cube + cylinder: cylinder wins and the missing-sphere note is added", () => {
    const comparison = buildComparison(results, ["cube", "cylinder"]);
    const insight = buildInsight(comparison, 333);

    expect(insight.winnerShape).toBe("cylinder");
    expect(insight.winnerName).toBe("Closed Cylinder");
    expect(insight.winnerAreaLabel).toBe("265.96 cm²");
    expect(insight.selectedSentence).toBe(
      "The closed cylinder has the lowest surface area among the selected shapes: 265.96 cm² at V = 333 cm³.",
    );
    expect(insight.savingsSentence).toBe("That is 7.7% less than the cube.");
    expect(insight.missingSphereNote).toContain("The sphere is not in your current selection");
    expect(insight.summary).toContain(insight.missingSphereNote ?? "");
    expect(insight.reportConclusion).toContain("sphere is not in your current selection");
    expect(insight.allThreeSelected).toBe(false);
  });

  it("cube + sphere: sphere wins with a single comparator clause and no missing note", () => {
    const comparison = buildComparison(results, ["cube", "sphere"]);
    const insight = buildInsight(comparison, 333);
    expect(insight.winnerShape).toBe("sphere");
    expect(insight.savingsSentence).toBe("That is 19.4% less than the cube.");
    expect(insight.missingSphereNote).toBeNull();
  });

  it("cylinder + sphere: sphere wins and reports the compact comparator", () => {
    const comparison = buildComparison(results, ["cylinder", "sphere"]);
    const insight = buildInsight(comparison, 333);
    expect(insight.winnerShape).toBe("sphere");
    expect(insight.savingsSentence).toBe("That is 12.6% less than the closed cylinder.");
  });

  it("single selection: no comparison claims, honest wording", () => {
    for (const shape of ALL) {
      const comparison = buildComparison(results, [shape]);
      const insight = buildInsight(comparison, 333);
      const metaName = shape === "cube" ? "cube" : shape === "cylinder" ? "closed cylinder" : "sphere";
      const area =
        shape === "cube" ? "288.26 cm²" : shape === "cylinder" ? "265.96 cm²" : "232.33 cm²";

      expect(insight.winnerShape).toBe(shape);
      expect(insight.hasComparison).toBe(false);
      expect(insight.selectedCount).toBe(1);
      expect(insight.selectedSentence).toBe(
        `Only the ${metaName} is selected. Its minimum surface area is ${area} at V = 333 cm³.`,
      );
      expect(insight.savingsSentence).toBeNull();
      expect(insight.missingSphereNote).toBeNull();
      expect(insight.summary).toBe(insight.selectedSentence);
      expect(insight.reportConclusion).toBe(insight.selectedSentence);
    }
  });
});

describe("buildFinalConclusion", () => {
  const run = createOptimizationRun(333, ALL);

  it("all three selected: distinguishes the restricted comparison from the theorem", () => {
    const conclusion = buildFinalConclusion(run.results, run.comparison, 333);
    expect(conclusion.headline).toBe("The sphere is the most efficient of the three shapes.");
    expect(conclusion.selectedParagraph).toBe(
      "The sphere has the lowest surface area among the selected shapes: 232.33 cm² at V = 333 cm³. That is 12.6% less than the closed cylinder and 19.4% less than the cube.",
    );
    expect(conclusion.fullModelParagraph).toContain("the sphere needs 232.33 cm²");
    expect(conclusion.fullModelParagraph).toContain("the closed cylinder 265.96 cm²");
    expect(conclusion.fullModelParagraph).toContain("and the cube 288.26 cm²");
    expect(conclusion.fullModelParagraph).toContain("S_sphere(V) < S_cylinder(V) < S_cube(V)");
    expect(conclusion.theoremParagraph).toContain("isoperimetric theorem");
    expect(conclusion.theoremParagraph).toContain("does not prove it");
    expect(conclusion.theoremParagraph).toContain("cites it rather than claiming a proof");
  });

  it("partial selection: headline reflects the current winner, full model still compares all three", () => {
    const run2 = createOptimizationRun(333, ["cube", "cylinder"]);
    const conclusion = buildFinalConclusion(run2.results, run2.comparison, 333);
    expect(conclusion.headline).toBe("The closed cylinder leads your current selection.");
    expect(conclusion.selectedParagraph).toContain("closed cylinder");
    expect(conclusion.selectedParagraph).not.toContain("sphere has the lowest");
    expect(conclusion.fullModelParagraph).toContain("Compare all three shapes at V = 333 cm³");
    expect(conclusion.theoremParagraph).toContain("classical isoperimetric theorem");
  });

  it("single selection: headline invites a comparison", () => {
    for (const [shape, expected] of [
      ["cube", "The Cube is selected — add a second shape to compare."],
      ["cylinder", "The Closed Cylinder is selected — add a second shape to compare."],
      ["sphere", "The Sphere is selected — add a second shape to compare."],
    ] as const) {
      const single = createOptimizationRun(333, [shape]);
      const conclusion = buildFinalConclusion(single.results, single.comparison, 333);
      expect(conclusion.headline).toBe(expected);
      expect(conclusion.selectedParagraph).not.toContain("less than");
    }
  });

  it("verifiedVolumeLabel formats computed volumes precisely", () => {
    expect(verifiedVolumeLabel(333)).toBe("333.00 cm³");
    expect(verifiedVolumeLabel(0.5)).toBe("0.50 cm³");
    expect(verifiedVolumeLabel(0.005)).toBe("0.0050 cm³");
  });
});
