import type { jsPDF } from "jspdf";
import type { ReportData } from "./report-data";
import { buildReportFilename, formatInputVolume } from "./report-data";
import { formatDimensionsPlain } from "./copy";
import { SHAPE_META } from "@/lib/optimization/shape-meta";
import { buildFinalConclusion, buildInsight } from "@/lib/optimization/insights";
import {
  formatArea,
  formatFlexible,
  formatPercentDelta,
  formatVolumeCompact,
  formatVolumePrecise,
} from "@/lib/optimization/format";
import { VOLUME_UNITS } from "@/lib/math/units";
import { PDF_DERIVATIONS } from "./derivation-text";
import type { ShapeId } from "@/types/optimization";

export interface PdfFontData {
  regularBase64: string;
  boldBase64: string;
}

export interface PdfOptions {
  /** Injected fonts make deterministic, network-free testing possible. */
  fonts?: PdfFontData;
  /** Override for print/export timestamp. */
  generatedAt?: Date;
}

type RGB = [number, number, number];

const COLORS = {
  navy: [32, 50, 74] as RGB,
  muted: [95, 112, 132] as RGB,
  blue: [61, 127, 189] as RGB,
  blueDark: [46, 99, 151] as RGB,
  line: [222, 234, 244] as RGB,
  white: [255, 255, 255] as RGB,
  babyBlue: [215, 237, 255] as RGB,
  softBlue: [185, 222, 250] as RGB,
  pink: [248, 220, 235] as RGB,
  peach: [255, 226, 201] as RGB,
  paleBlue: [244, 250, 255] as RGB,
  palePink: [255, 245, 250] as RGB,
  spineBlue: [139, 191, 233] as RGB,
  spinePink: [228, 166, 199] as RGB,
  spinePeach: [242, 190, 140] as RGB,
};

const SHAPE_ACCENTS: Record<ShapeId, RGB> = {
  cube: COLORS.spineBlue,
  cylinder: [111, 168, 216],
  sphere: COLORS.spinePink,
};

const FONT_FAMILY = "DejaVuSans";
const FONT_REGULAR_FILE = "DejaVuSans.ttf";
const FONT_BOLD_FILE = "DejaVuSans-Bold.ttf";

let cachedFonts: PdfFontData | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/** Loads the embedded Unicode fonts from /public/fonts on demand (cached). */
export async function loadEmbeddedPdfFonts(): Promise<PdfFontData> {
  if (cachedFonts) return cachedFonts;

  const [regularResponse, boldResponse] = await Promise.all([
    fetch("/fonts/DejaVuSans.ttf"),
    fetch("/fonts/DejaVuSans-Bold.ttf"),
  ]);

  if (!regularResponse.ok || !boldResponse.ok) {
    throw new Error("Could not load the report fonts.");
  }

  const [regularBuffer, boldBuffer] = await Promise.all([
    regularResponse.arrayBuffer(),
    boldResponse.arrayBuffer(),
  ]);

  cachedFonts = {
    regularBase64: arrayBufferToBase64(regularBuffer),
    boldBase64: arrayBufferToBase64(boldBuffer),
  };
  return cachedFonts;
}

interface TextOptions {
  size?: number;
  style?: "normal" | "bold";
  color?: RGB;
  x?: number;
  width?: number;
  lineHeight?: number;
  gap?: number;
  align?: "left" | "right" | "center";
}

const PAGE_WIDTH = 210;
const MARGIN = 16;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const CONTENT_BOTTOM = 276;

class PdfLayout {
  readonly doc: jsPDF;
  y = MARGIN;

  constructor(doc: jsPDF) {
    this.doc = doc;
  }

  newPage(): void {
    this.doc.addPage();
    this.y = MARGIN;
  }

  ensure(height: number): boolean {
    if (this.y + height > CONTENT_BOTTOM) {
      this.newPage();
      return true;
    }
    return false;
  }

  setTextStyle(size: number, style: "normal" | "bold", color: RGB): void {
    this.doc.setFont(FONT_FAMILY, style);
    this.doc.setFontSize(size);
    this.doc.setTextColor(color[0], color[1], color[2]);
  }

  /** Draws a single line with `top` as the top of the line box. */
  text(
    value: string,
    x: number,
    top: number,
    size: number,
    style: "normal" | "bold",
    color: RGB,
    align: "left" | "right" | "center" = "left",
  ): void {
    this.setTextStyle(size, style, color);
    const baseline = top + size * 0.32;
    this.doc.text(value, x, baseline, { align });
  }

  measureLines(value: string, width: number, size: number, style: "normal" | "bold"): string[] {
    this.doc.setFont(FONT_FAMILY, style);
    this.doc.setFontSize(size);
    return this.doc.splitTextToSize(value, width) as string[];
  }

  paragraph(value: string, options: TextOptions = {}): void {
    const size = options.size ?? 8.8;
    const style = options.style ?? "normal";
    const color = options.color ?? COLORS.navy;
    const x = options.x ?? MARGIN;
    const width = options.width ?? CONTENT_WIDTH - (x - MARGIN);
    const lineHeight = options.lineHeight ?? size * 0.5;
    const gap = options.gap ?? 0;
    const align = options.align ?? "left";

    const lines = this.measureLines(value, width, size, style);
    for (const line of lines) {
      if (this.y + lineHeight > CONTENT_BOTTOM) this.newPage();
      this.text(line, align === "right" ? x + width : align === "center" ? x + width / 2 : x, this.y, size, style, color, align);
      this.y += lineHeight;
    }
    this.y += gap;
  }
}

function drawHeader(layout: PdfLayout, data: ReportData, generatedAt: Date): void {
  const { doc } = layout;
  const top = 14;
  const height = 48;

  doc.setFillColor(...COLORS.babyBlue);
  doc.roundedRect(MARGIN, top, CONTENT_WIDTH, height, 6, 6, "F");

  // Small vector shape vignette.
  doc.setFillColor(...COLORS.white);
  doc.setDrawColor(...COLORS.white);
  doc.lines(
    [
      [0, 12],
      [10, 5],
      [0, -12],
      [-10, -5],
    ],
    MARGIN + 137,
    top + 9,
    [1, 1],
    "F",
    true,
  );
  doc.setFillColor(...COLORS.softBlue);
  doc.lines(
    [
      [0, 11],
      [8, 4],
      [0, -11],
      [-8, -4],
    ],
    MARGIN + 137,
    top + 21,
    [1, 1],
    "F",
    true,
  );
  doc.setFillColor(...COLORS.white);
  doc.roundedRect(MARGIN + 154, top + 16, 9, 16, 4, 4, "F");
  doc.setFillColor(234, 246, 255);
  doc.ellipse(MARGIN + 158.5, top + 16, 4.5, 1.8, "F");
  doc.setFillColor(...COLORS.pink);
  doc.circle(MARGIN + 171, top + 23, 5.6, "F");
  doc.setFillColor(255, 255, 255);
  doc.circle(MARGIN + 169.4, top + 21.2, 1.7, "F");

  layout.text("ADVANCED CALCULUS PROJECT  ·  PDF REPORT", MARGIN + 7, top + 5.5, 7.3, "bold", COLORS.blueDark);
  layout.text("Smart Container Optimizer", MARGIN + 7, top + 11, 19.5, "bold", COLORS.navy);
  layout.text(
    "Surface-area optimization under a fixed volume constraint",
    MARGIN + 7,
    top + 23.5,
    9.1,
    "normal",
    COLORS.navy,
  );
  const dateLabel = new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(generatedAt);
  layout.text(`Generated locally on ${dateLabel}`, MARGIN + 7, top + 36, 7.6, "normal", COLORS.blueDark);

  layout.y = top + height + 6;
}

function drawSummaryTiles(layout: PdfLayout, data: ReportData): void {
  const { doc } = layout;
  const top = layout.y;
  const height = 21;
  const gap = 3;
  const tileWidth = (CONTENT_WIDTH - gap * 2) / 3;
  const unitLabel = VOLUME_UNITS[data.inputUnit].label;
  const shortNames = data.run.comparison.selected
    .map((shape) => SHAPE_META[shape].shortName)
    .join(" · ");

  const tiles = [
    { label: "INPUT VOLUME", value: formatInputVolume(data), size: 11.5 },
    {
      label: "NORMALIZED VOLUME",
      value: `${formatFlexible(data.normalizedVolumeCm3, 6)} cm³`,
      size: 11.5,
    },
    {
      label: "SHAPES COMPARED",
      value: shortNames,
      size: data.run.comparison.selected.length === 3 ? 9.8 : 10.6,
    },
  ];

  tiles.forEach((tile, index) => {
    const x = MARGIN + index * (tileWidth + gap);
    doc.setFillColor(...COLORS.paleBlue);
    doc.roundedRect(x, top, tileWidth, height, 3.5, 3.5, "F");
    layout.text(tile.label, x + 4, top + 3.6, 7, "bold", COLORS.muted);
    layout.text(tile.value, x + 4, top + 9.6, tile.size, "bold", COLORS.navy);
  });

  // Unit footnote keeps non-cm³ inputs transparent.
  layout.y = top + height + 2.8;
  layout.paragraph(
    `1 cm³ = 1 ml, 1 liter = 1,000 cm³. The input ${formatVolumeCompact(data.inputValue, unitLabel)} equals ${formatFlexible(data.normalizedVolumeCm3, 6)} cm³.`,
    { size: 7.4, color: COLORS.muted, lineHeight: 3.9, gap: 3.4 },
  );
}

function drawBestChoice(layout: PdfLayout, data: ReportData): void {
  const { doc } = layout;
  const insight = buildInsight(data.run.comparison, data.run.volumeCm3);
  const summaryLines = layout.measureLines(insight.summary, CONTENT_WIDTH - 18, 8.7, "normal");
  const height = 21 + summaryLines.length * 4.5 + 4.5;

  layout.ensure(height + 4);
  const top = layout.y;

  doc.setFillColor(...COLORS.palePink);
  doc.roundedRect(MARGIN, top, CONTENT_WIDTH, height, 5, 5, "F");
  doc.setFillColor(...COLORS.spinePink);
  doc.roundedRect(MARGIN + 5, top + 5, 1.7, height - 10, 0.85, 0.85, "F");

  layout.text(
    data.run.comparison.hasComparison
      ? "BEST CHOICE AMONG THE SELECTED SHAPES"
      : "ONLY SELECTED SHAPE",
    MARGIN + 11,
    top + 4.8,
    7.2,
    "bold",
    COLORS.blueDark,
  );
  layout.text(insight.winnerName, MARGIN + 11, top + 9.8, 15.5, "bold", COLORS.navy);
  layout.text(insight.winnerAreaLabel, PAGE_WIDTH - MARGIN - 6, top + 9.4, 15.5, "bold", COLORS.navy, "right");

  let lineTop = top + 20.5;
  for (const line of summaryLines) {
    layout.text(line, MARGIN + 11, lineTop, 8.7, "normal", COLORS.navy);
    lineTop += 4.5;
  }

  layout.y = top + height + 7;
}

function drawSectionHeading(layout: PdfLayout, title: string, subtitle?: string): void {
  layout.ensure(subtitle ? 20 : 15);
  const { doc } = layout;
  const top = layout.y;

  doc.setFillColor(...COLORS.blue);
  doc.roundedRect(MARGIN, top + 1.2, 1.8, 6.4, 0.9, 0.9, "F");
  layout.text(title, MARGIN + 5.5, top + 0.6, 13.2, "bold", COLORS.navy);
  layout.y = top + 8.6;
  if (subtitle) {
    layout.paragraph(subtitle, { size: 8.4, color: COLORS.muted, lineHeight: 4.2, gap: 2.6 });
  } else {
    layout.y += 2;
  }
}

function drawResultsTable(layout: PdfLayout, data: ReportData): void {
  const { doc } = layout;
  const { comparison, results } = data.run;

  drawSectionHeading(
    layout,
    "Ranked results",
    "Lower surface area means less material for the same volume. Percentages show extra surface area relative to the best selected option.",
  );

  const columns = [
    { label: "Shape", width: 31 },
    { label: "Optimal dimensions", width: 56 },
    { label: "Min. surface area", width: 29 },
    { label: "vs. best", width: 21 },
    { label: "Status", width: 41 },
  ];
  const padding = 2.4;
  const headerHeight = 8.4;

  const drawHeaderRow = () => {
    layout.ensure(headerHeight + 12);
    const top = layout.y;
    doc.setFillColor(...COLORS.paleBlue);
    doc.roundedRect(MARGIN, top, CONTENT_WIDTH, headerHeight, 2.5, 2.5, "F");
    let x = MARGIN;
    for (const column of columns) {
      layout.text(column.label.toUpperCase(), x + padding, top + 2.7, 6.8, "bold", COLORS.muted);
      x += column.width;
    }
    layout.y = top + headerHeight;
  };

  drawHeaderRow();

  comparison.ranking.forEach((entry, index) => {
    const result = results[entry.shape];
    const meta = SHAPE_META[entry.shape];
    const dimsLines = layout.measureLines(formatDimensionsPlain(result), columns[1].width - padding * 2, 8.1, "normal");
    const statusLines = layout.measureLines(
      result.statusLabel,
      columns[4].width - padding * 2,
      8.1,
      "normal",
    );
    const lineCount = Math.max(dimsLines.length, statusLines.length, 1);
    const rowHeight = Math.max(11, lineCount * 4.2 + 4.6);

    if (layout.y + rowHeight > CONTENT_BOTTOM) {
      layout.newPage();
      drawHeaderRow();
    }

    const top = layout.y;
    if (entry.isWinner) {
      doc.setFillColor(...COLORS.palePink);
      doc.rect(MARGIN, top, CONTENT_WIDTH, rowHeight, "F");
      doc.setFillColor(...COLORS.spinePink);
      doc.rect(MARGIN, top, 1.4, rowHeight, "F");
    } else if (index % 2 === 1) {
      doc.setFillColor(250, 252, 254);
      doc.rect(MARGIN, top, CONTENT_WIDTH, rowHeight, "F");
    }
    doc.setDrawColor(...COLORS.line);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, top + rowHeight, MARGIN + CONTENT_WIDTH, top + rowHeight);

    let x = MARGIN;
    const textTop = top + 3.6;

    // Shape
    layout.text(meta.name, x + padding, textTop, 8.3, "bold", COLORS.navy);
    if (entry.isWinner) {
      layout.text("Best choice", x + padding, textTop + 4.3, 7.1, "bold", COLORS.blueDark);
    } else {
      layout.text(`Rank ${entry.rank}`, x + padding, textTop + 4.3, 7.1, "normal", COLORS.muted);
    }
    x += columns[0].width;

    // Dimensions
    dimsLines.forEach((line, lineIndex) => {
      layout.text(line, x + padding, textTop + lineIndex * 4.2, 8.1, "normal", COLORS.navy);
    });
    x += columns[1].width;

    // Area
    layout.text(formatArea(result.surfaceAreaCm2), x + padding, textTop, 8.5, "bold", COLORS.navy);
    x += columns[2].width;

    // vs best
    layout.text(
      entry.isWinner ? "Best" : formatPercentDelta(entry.vsBestPercent),
      x + padding,
      textTop,
      8.4,
      "bold",
      COLORS.blueDark,
    );
    x += columns[3].width;

    // Status
    statusLines.forEach((line, lineIndex) => {
      layout.text(line, x + padding, textTop + lineIndex * 4.2, 8.1, "normal", COLORS.navy);
    });

    layout.y = top + rowHeight;
  });

  layout.y += 7.5;
}

function drawShapeDetails(layout: PdfLayout, data: ReportData): void {
  const { doc } = layout;
  const { comparison, results } = data.run;

  drawSectionHeading(layout, "Results in detail");

  comparison.ranking.forEach((entry) => {
    const result = results[entry.shape];
    const meta = SHAPE_META[entry.shape];
    const height = 26.5;

    layout.ensure(height + 3.5);
    const top = layout.y;

    doc.setFillColor(...(entry.isWinner ? COLORS.palePink : COLORS.paleBlue));
    doc.roundedRect(MARGIN, top, CONTENT_WIDTH, height, 4, 4, "F");
    doc.setFillColor(...SHAPE_ACCENTS[entry.shape]);
    doc.roundedRect(MARGIN + 5, top + 4.5, 9, 9, 2.5, 2.5, "F");

    layout.text(meta.name, MARGIN + 18, top + 4.4, 11.2, "bold", COLORS.navy);
    layout.text(formatArea(result.surfaceAreaCm2), MARGIN + CONTENT_WIDTH - 5, top + 4.2, 13.2, "bold", COLORS.navy, "right");

    layout.text(
      `Optimal dimensions: ${formatDimensionsPlain(result)}`,
      MARGIN + 5.5,
      top + 13,
      8.3,
      "normal",
      COLORS.navy,
    );
    layout.text(
      entry.isWinner
        ? entry.shape === "sphere" && comparison.hasComparison
          ? "Lowest surface area (best of three)"
          : "Lowest surface area among selected"
        : `${formatPercentDelta(entry.vsBestPercent)} more area than best`,
      MARGIN + CONTENT_WIDTH - 5,
      top + 13.1,
      8,
      "bold",
      COLORS.blueDark,
      "right",
    );

    layout.text(
      `Verified volume: ${formatVolumePrecise(result.verifiedVolumeCm3)} (check ${result.volumeVerified ? "passed" : "failed"})   ·   Status: ${result.statusLabel}`,
      MARGIN + 5.5,
      top + 19.2,
      7.9,
      "normal",
      COLORS.muted,
    );

    layout.y = top + height + 3.6;
  });

  layout.y += 4;
}

function drawDerivations(layout: PdfLayout): void {
  const { doc } = layout;
  drawSectionHeading(
    layout,
    "Mathematical derivations",
    "Every formula below is general in V > 0; the numbers in the report are computed from these results.",
  );

  for (const derivation of PDF_DERIVATIONS) {
    layout.ensure(17);
    const top = layout.y;
    layout.text(derivation.title, MARGIN, top, 10.2, "bold", COLORS.navy);
    doc.setDrawColor(...COLORS.line);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, top + 5.9, MARGIN + CONTENT_WIDTH, top + 5.9);
    layout.y = top + 8.4;

    for (const step of derivation.steps) {
      if (step.kind === "formula") {
        layout.ensure(7);
        const formulaTop = layout.y - 0.5;
        const lines = layout.measureLines(step.value, CONTENT_WIDTH - 8, 8.4, "bold");
        // Only shade compact blocks; long wrapped formulas simply indent.
        if (lines.length === 1) {
          layout.ensure(7);
          doc.setFillColor(...COLORS.paleBlue);
          doc.roundedRect(MARGIN + 1, formulaTop - 0.8, CONTENT_WIDTH - 2, 6.2, 1.5, 1.5, "F");
          layout.text(step.value, MARGIN + 4, formulaTop, 8.4, "bold", COLORS.blueDark);
          layout.y = formulaTop + 7;
        } else {
          layout.paragraph(step.value, {
            size: 8.4,
            style: "bold",
            color: COLORS.blueDark,
            x: MARGIN + 4,
            width: CONTENT_WIDTH - 8,
            lineHeight: 4.1,
            gap: 2.2,
          });
        }
      } else {
        layout.paragraph(step.value, {
          size: 8.55,
          color: COLORS.navy,
          lineHeight: 4.25,
          gap: 1.2,
        });
      }
    }
    layout.y += 3.6;
  }
}

function drawConclusion(layout: PdfLayout, data: ReportData): void {
  const conclusion = buildFinalConclusion(data.run.results, data.run.comparison, data.run.volumeCm3);
  layout.ensure(40);
  drawSectionHeading(layout, "Conclusion and scope");

  layout.paragraph(conclusion.selectedParagraph, { size: 8.9, lineHeight: 4.5, gap: 2.4 });
  layout.paragraph(conclusion.fullModelParagraph, { size: 8.9, lineHeight: 4.5, gap: 4.2 });

  layout.ensure(26);
  layout.text("Scope of the result", MARGIN, layout.y, 9.8, "bold", COLORS.navy);
  layout.y += 5.6;
  layout.paragraph(conclusion.theoremParagraph, { size: 8.7, lineHeight: 4.4, gap: 4 });

  layout.ensure(12);
  layout.paragraph(
    "Report generated by Smart Container Optimizer. Calculations run locally in your browser; no account is required and no personal data is collected.",
    { size: 7.6, color: COLORS.muted, lineHeight: 3.9, gap: 0 },
  );
}

function drawFooters(doc: jsPDF): void {
  const total = doc.getNumberOfPages();
  for (let page = 1; page <= total; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...COLORS.line);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, 282.5, PAGE_WIDTH - MARGIN, 282.5);
    doc.setFont(FONT_FAMILY, "normal");
    doc.setFontSize(7.3);
    doc.setTextColor(...COLORS.muted);
    doc.text("Smart Container Optimizer  ·  Advanced Calculus Project", MARGIN, 286.8);
    doc.text(`Page ${page} of ${total}`, PAGE_WIDTH - MARGIN, 286.8, { align: "right" });
  }
}

/**
 * Builds the full PDF report as a jsPDF document. No filesystem or network is
 * touched when `options.fonts` is provided, which keeps the core testable.
 */
export async function generateOptimizationPdf(
  data: ReportData,
  options: PdfOptions = {},
): Promise<jsPDF> {
  const [{ jsPDF: JsPdfConstructor }, fonts] = await Promise.all([
    import("jspdf"),
    options.fonts ? Promise.resolve(options.fonts) : loadEmbeddedPdfFonts(),
  ]);

  const doc = new JsPdfConstructor({ unit: "mm", format: "a4", compress: true });
  doc.addFileToVFS(FONT_REGULAR_FILE, fonts.regularBase64);
  doc.addFont(FONT_REGULAR_FILE, FONT_FAMILY, "normal");
  doc.addFileToVFS(FONT_BOLD_FILE, fonts.boldBase64);
  doc.addFont(FONT_BOLD_FILE, FONT_FAMILY, "bold");
  doc.setFont(FONT_FAMILY, "normal");

  const generatedAt = options.generatedAt ?? new Date();
  doc.setProperties({
    title: "Smart Container Optimizer — Optimization Report",
    subject: "Surface-area optimization of a cube, closed cylinder, and sphere at fixed volume",
    author: "Smart Container Optimizer · Advanced Calculus Project",
    creator: "Smart Container Optimizer",
  });

  const layout = new PdfLayout(doc);
  drawHeader(layout, data, generatedAt);
  drawSummaryTiles(layout, data);
  drawBestChoice(layout, data);
  drawResultsTable(layout, data);
  drawShapeDetails(layout, data);
  drawDerivations(layout);
  drawConclusion(layout, data);
  drawFooters(doc);

  return doc;
}

/** Generates and triggers a browser download; safe to call from a click handler. */
export async function downloadOptimizationPdf(data: ReportData): Promise<void> {
  const doc = await generateOptimizationPdf(data);
  doc.save(buildReportFilename(data));
}

export { PDF_DERIVATIONS };
