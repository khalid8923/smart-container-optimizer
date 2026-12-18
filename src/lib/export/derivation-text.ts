/**
 * Plain-Unicode derivations used by the PDF report and the print stylesheet.
 * They mirror the on-screen KaTeX panels in `src/lib/optimization/derivations.ts`
 * so every output format presents the same mathematics.
 */

export interface PlainDerivationStep {
  kind: "text" | "formula";
  value: string;
}

export interface PlainDerivation {
  title: string;
  steps: PlainDerivationStep[];
}

export const PDF_DERIVATIONS: PlainDerivation[] = [
  {
    title: "1. Cube — optimal rectangular cuboid",
    steps: [
      {
        kind: "text",
        value: "Let the edges be x, y, z > 0. With V fixed, xyz = V, so z = V/(xy).",
      },
      { kind: "formula", value: "S(x, y) = 2(xy + xz + yz) = 2(xy + V/x + V/y)" },
      {
        kind: "text",
        value: "Set the first partial derivatives equal to zero:",
      },
      { kind: "formula", value: "S_x = 2(y - V/x²) = 0,    S_y = 2(x - V/y²) = 0" },
      {
        kind: "formula",
        value: "=> y = V/x² and x = V/y²  =>  x³ = y³ = V  =>  x = y = z = V^(1/3)",
      },
      {
        kind: "text",
        value: "At this stationary point, the second partial derivatives are:",
      },
      {
        kind: "formula",
        value: "S_xx = 4V/x³ = 4,    S_yy = 4V/y³ = 4,    S_xy = 2",
      },
      {
        kind: "formula",
        value: "D = S_xx·S_yy - (S_xy)² = 16 - 4 = 12 > 0  and  S_xx = 4 > 0  =>  local minimum",
      },
      {
        kind: "text",
        value:
          "Global check: S → ∞ at the boundary, and AM–GM gives S = 2(xy + V/x + V/y) ≥ 6V^(2/3), with equality exactly when xy = V/x = V/y, i.e. x = y = z = V^(1/3).",
      },
      { kind: "formula", value: "S_cube,min = 6V^(2/3)" },
    ],
  },
  {
    title: "2. Closed cylinder — both circular caps included",
    steps: [
      {
        kind: "text",
        value:
          "Fix V = πr²h, so h = V/(πr²). The total surface area adds two caps to the lateral surface:",
      },
      { kind: "formula", value: "S(r) = 2πr² + 2πrh = 2πr² + 2V/r,    r > 0" },
      {
        kind: "formula",
        value: "S'(r) = 4πr - 2V/r² = 0  =>  r³ = V/(2π)  =>  r = (V/(2π))^(1/3)",
      },
      { kind: "formula", value: "h = V/(πr²) = 2r    (height equals diameter)" },
      {
        kind: "formula",
        value: "S''(r) = 4π + 4V/r³ > 0 for every r > 0;  at the critical point  S''(r) = 12π > 0",
      },
      {
        kind: "text",
        value:
          "S is strictly convex on r > 0 and tends to infinity as r → 0⁺ or r → ∞, so the unique critical point is the global minimum.",
      },
      {
        kind: "formula",
        value: "S_cyl,min = 2πr² + 2πr(2r) = 6πr² = (54π)^(1/3) V^(2/3)",
      },
    ],
  },
  {
    title: "3. Sphere — fixed-volume candidate",
    steps: [
      {
        kind: "text",
        value: "For a sphere, V = (4/3)πr³ determines one positive radius:",
      },
      { kind: "formula", value: "r = (3V/(4π))^(1/3)" },
      {
        kind: "text",
        value:
          "There is no free shape parameter to optimize, so the sphere enters as a fixed-volume candidate. Its surface area is:",
      },
      { kind: "formula", value: "S_sphere = 4πr² = (36π)^(1/3) V^(2/3)" },
      {
        kind: "text",
        value:
          "Differentiating this radius formula is not a minimization proof over shapes. The sphere's optimality among all closed surfaces is the separate classical isoperimetric theorem, cited in the conclusion.",
      },
    ],
  },
  {
    title: "4. Comparing all three shapes",
    steps: [
      {
        kind: "formula",
        value: "S_cube = 216^(1/3)·V^(2/3),   S_cyl = (54π)^(1/3)·V^(2/3),   S_sphere = (36π)^(1/3)·V^(2/3)",
      },
      {
        kind: "text",
        value:
          "Because 36π < 54π < 216 (using π < 4), S_sphere < S_cyl < S_cube for every V > 0. The ratios do not depend on the volume:",
      },
      {
        kind: "formula",
        value: "S_cyl / S_sphere = (3/2)^(1/3) ≈ 1.1447    (+14.47% extra area for the cylinder)",
      },
      {
        kind: "formula",
        value: "S_cube / S_sphere = (6/π)^(1/3) ≈ 1.2407    (+24.07% extra area for the cube)",
      },
      {
        kind: "formula",
        value: "S_cube / S_cyl = (4/π)^(1/3) ≈ 1.0839    (+8.39% extra area for the cube)",
      },
      {
        kind: "text",
        value:
          "This proves the ordering only inside the three-shape family. The classical isoperimetric theorem — the sphere uniquely minimizes surface area among all sufficiently regular closed surfaces enclosing a given volume — is broader and is cited, not claimed as a proof by differentiation.",
      },
    ],
  },
];
