import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildReportFilename,
  createReportData,
  formatInputVolume,
} from "./report-data";
import {
  buildCopyText,
  formatDimensionsCompact,
  formatDimensionsPlain,
} from "./copy";
import { PDF_DERIVATIONS } from "./derivation-text";
import { generateOptimizationPdf } from "./pdf";
import type { ShapeId } from "@/types/optimization";

const ALL: ShapeId[] = ["cube", "cylinder", "sphere"];

const TEST_FONTS = {
  regularBase64: readFileSync(join(process.cwd(), "public/fonts/DejaVuSans.ttf")).toString(
    "base64",
  ),
  boldBase64: readFileSync(
    join(process.cwd(), "public/fonts/DejaVuSans-Bold.ttf"),
  ).toString("base64"),
};

function makeData(overrides: Partial<Parameters<typeof createReportData>[0]> = {}) {
  return createReportData({
    inputValue: 333,
    inputUnit: "cm3",
    normalizedVolumeCm3: 333,
    selectedShapes: ALL,
    ...overrides,
  });
}

describe("report data", () => {
  it("creates a run from the normalized volume and selected shapes", () => {
    const data = makeData();
    expect(data.normalizedVolumeCm3).toBe(333);
    expect(data.selectedShapes).toEqual(["cube", "cylinder", "sphere"]);
    expect(data.run.volumeCm3).toBe(333);
    expect(data.run.comparison.winner.shape).toBe("sphere");
    expect(data.run.results.sphere.surfaceAreaCm2).toBeCloseTo(232.3344514781, 6);
  });

  it("normalizes the selected shape order", () => {
    const data = makeData({ selectedShapes: ["sphere", "cube"] });
    expect(data.selectedShapes).toEqual(["cube", "sphere"]);
    expect(data.run.comparison.selected).toEqual(["cube", "sphere"]);
  });

  it("formats the input volume with its unit label", () => {
    expect(formatInputVolume(makeData())).toBe("333 cm³");
    expect(
      formatInputVolume(
        makeData({ inputValue: 0.333, inputUnit: "l", normalizedVolumeCm3: 333 }),
      ),
    ).toBe("0.333 liters");
    expect(
      formatInputVolume(
        makeData({ inputValue: 500, inputUnit: "ml", normalizedVolumeCm3: 500 }),
      ),
    ).toBe("500 ml");
    expect(
      formatInputVolume(
        makeData({ inputValue: 1234567, inputUnit: "cm3", normalizedVolumeCm3: 1234567 }),
      ),
    ).toBe("1,234,567 cm³");
  });

  it("builds deterministic, filesystem-safe PDF filenames", () => {
    expect(buildReportFilename(makeData())).toBe(
      "smart-container-optimizer-333cm3.pdf",
    );
    expect(
      buildReportFilename(
        makeData({ inputValue: 0.5, inputUnit: "l", normalizedVolumeCm3: 500 }),
      ),
    ).toBe("smart-container-optimizer-0.5l.pdf");
    expect(
      buildReportFilename(
        makeData({ inputValue: 42, inputUnit: "ml", normalizedVolumeCm3: 42 }),
      ),
    ).toBe("smart-container-optimizer-42ml.pdf");
    expect(
      buildReportFilename(
        makeData({ inputValue: -1.5e-7, inputUnit: "cm3", normalizedVolumeCm3: 0.001 }),
      ),
    ).toBe("smart-container-optimizer--1.5e-7cm3.pdf");
  });
});

describe("copy results and plain formatting", () => {
  it("formats dimensions for every shape", () => {
    const data = makeData();
    expect(formatDimensionsPlain(data.run.results.cube)).toBe("x = y = z = 6.93 cm");
    expect(formatDimensionsPlain(data.run.results.cylinder)).toBe(
      "r = 3.76 cm, h = 7.51 cm",
    );
    expect(formatDimensionsPlain(data.run.results.sphere)).toBe("r = 4.30 cm");
    expect(formatDimensionsCompact(data.run.results.cube)).toBe("x = y = z = 6.93 cm");
    expect(formatDimensionsCompact(data.run.results.cylinder)).toBe(
      "r = 3.76 cm · h = 7.51 cm",
    );
    expect(formatDimensionsCompact(data.run.results.sphere)).toBe("r = 4.30 cm");
  });

  it("builds a complete plain-text summary for all three shapes", () => {
    const text = buildCopyText(makeData());
    const lines = text.split("\n");

    expect(lines[0]).toBe("SMART CONTAINER OPTIMIZER — Results");
    expect(text).toContain("Input volume: 333 cm³");
    expect(text).toContain("Normalized volume: 333 cm³");
    expect(text).toContain("Shapes compared: Cube, Closed Cylinder, Sphere");
    expect(text).toContain("1. Sphere — BEST CHOICE");
    expect(text).toContain("2. Closed Cylinder — +14.5% vs best");
    expect(text).toContain("3. Cube — +24.1% vs best");
    expect(text).toContain("Optimal dimensions: r = 4.30 cm");
    expect(text).toContain("Surface area: 232.33 cm²");
    expect(text).toContain("Verified volume: 333.00 cm³");
    expect(text).toContain("CONCLUSION");
    expect(text).toContain("That is 12.6% less than the closed cylinder and 19.4% less than the cube.");
    expect(text).toContain("SCOPE NOTE");
    expect(text).toContain("isoperimetric theorem");
    expect(text).toContain("Generated locally by Smart Container Optimizer");
  });

  it("uses the original unit for the input line and adapts to partial selections", () => {
    const liters = buildCopyText(
      makeData({ inputValue: 0.333, inputUnit: "l", normalizedVolumeCm3: 333 }),
    );
    expect(liters).toContain("Input volume: 0.333 liters");
    expect(liters).toContain("Normalized volume: 333 cm³");

    const pair = buildCopyText(makeData({ selectedShapes: ["cube", "cylinder"] }));
    expect(pair).toContain("Shapes compared: Cube, Closed Cylinder");
    expect(pair).not.toContain("Closed Cylinder, Sphere");
    expect(pair).toContain("1. Closed Cylinder — BEST CHOICE");
    expect(pair).toContain("2. Cube — +8.4% vs best");
    expect(pair).not.toContain("1. Sphere");
    expect(pair).toContain("the sphere is always the most efficient of the three");

    const single = buildCopyText(makeData({ selectedShapes: ["sphere"] }));
    expect(single).toContain("1. Sphere — BEST CHOICE");
    expect(single).not.toContain("vs best");
    expect(single).toContain("Only the sphere is selected.");
  });
});

describe("plain-Unicode derivations", () => {
  it("contains four ordered derivations mirroring the on-screen panels", () => {
    expect(PDF_DERIVATIONS.map((d) => d.title)).toEqual([
      "1. Cube — optimal rectangular cuboid",
      "2. Closed cylinder — both circular caps included",
      "3. Sphere — fixed-volume candidate",
      "4. Comparing all three shapes",
    ]);
    for (const derivation of PDF_DERIVATIONS) {
      expect(derivation.steps.length).toBeGreaterThan(2);
      expect(derivation.steps.some((step) => step.kind === "formula")).toBe(true);
      expect(derivation.steps.some((step) => step.kind === "text")).toBe(true);
      for (const step of derivation.steps) {
        expect(step.value.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("retains Unicode math symbols and the final results", () => {
    const flat = PDF_DERIVATIONS.flatMap((d) => d.steps.map((s) => s.value)).join("\n");
    expect(flat).toContain("S_xx = 4");
    expect(flat).toContain("S''(r) = 12π > 0");
    expect(flat).toContain("S_cube,min = 6V^(2/3)");
    expect(flat).toContain("(54π)^(1/3)");
    expect(flat).toContain("(36π)^(1/3)");
    expect(flat).toContain("36π < 54π < 216");
    expect(flat).toContain("S_sphere < S_cyl < S_cube for every V > 0");
    expect(flat).toContain("sphere");
    expect(flat).toContain("isoperimetric");
  });
});

describe("PDF report generation", () => {
  it(
    "produces a valid multi-page PDF with embedded fonts for the reference run",
    async () => {
      const data = makeData();
      const doc = await generateOptimizationPdf(data, {
        fonts: TEST_FONTS,
        generatedAt: new Date("2026-01-15T10:00:00Z"),
      });

      const bytes = new Uint8Array(doc.output("arraybuffer") as ArrayBuffer);
      const text = new TextDecoder("latin1").decode(bytes);
      expect(text.startsWith("%PDF-")).toBe(true);
      expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
      expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(3);
      expect(doc.getNumberOfPages()).toBeLessThanOrEqual(8);
      expect(doc.internal.pageSize.getWidth()).toBeCloseTo(210, 0);
      expect(doc.internal.pageSize.getHeight()).toBeCloseTo(297, 0);
    },
    30_000,
  );

  it(
    "handles partial selections, liters, and extreme volumes without throwing",
    async () => {
      const cases = [
        makeData({ selectedShapes: ["cube"] }),
        makeData({ inputValue: 0.5, inputUnit: "l", normalizedVolumeCm3: 500 }),
        makeData({ inputValue: 0.001, inputUnit: "cm3", normalizedVolumeCm3: 0.001 }),
        makeData({
          inputValue: 1_000_000_000,
          inputUnit: "cm3",
          normalizedVolumeCm3: 1_000_000_000,
        }),
      ];
      for (const data of cases) {
        const doc = await generateOptimizationPdf(data, {
          fonts: TEST_FONTS,
          generatedAt: new Date("2026-01-15T10:00:00Z"),
        });
        expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(2);
        const text = new TextDecoder("latin1").decode(
          new Uint8Array(doc.output("arraybuffer") as ArrayBuffer),
        );
        expect(text.startsWith("%PDF-")).toBe(true);
      }
    },
    60_000,
  );
});
