import type { DerivationId } from "@/types/optimization";

export type DerivationStep =
  | { kind: "paragraph"; text: string }
  | { kind: "equation"; tex: string };

export interface DerivationContent {
  title: string;
  shortLabel: string;
  badge: string;
  summary: string;
  steps: DerivationStep[];
}

/**
 * Full symbolic derivations. Kept as data so the on-screen accordions, the print
 * report, and tests all present the same mathematics. Static strings only —
 * user input never touches TeX.
 */
export const DERIVATION_CONTENT: Record<DerivationId, DerivationContent> = {
  cube: {
    title: "Cube — the optimal rectangular cuboid",
    shortLabel: "Cube",
    badge: "01",
    summary:
      "Reduce the three-variable surface area to S(x, y), solve S_x = S_y = 0, then classify the critical point with the Hessian.",
    steps: [
      {
        kind: "paragraph",
        text: "Let a rectangular box have edges x, y, z > 0 and fixed volume V. Eliminating z = V/(xy) leaves two independent variables.",
      },
      {
        kind: "equation",
        tex: "\\begin{aligned} z &= \\frac{V}{xy}, \\qquad S(x,y) = 2(xy + xz + yz) \\\\ &= 2\\left(xy + \\frac{V}{x} + \\frac{V}{y}\\right) \\end{aligned}",
      },
      {
        kind: "paragraph",
        text: "Differentiate with respect to x and y, treating V as a constant.",
      },
      {
        kind: "equation",
        tex: "S_x = 2\\left(y - \\frac{V}{x^2}\\right), \\qquad S_y = 2\\left(x - \\frac{V}{y^2}\\right)",
      },
      {
        kind: "paragraph",
        text: "Setting both partial derivatives equal to zero gives a symmetric system:",
      },
      {
        kind: "equation",
        tex: "\\begin{aligned} y &= \\frac{V}{x^2}, \\quad x = \\frac{V}{y^2} \\\\ &\\Longrightarrow x^3 = V, \\quad y^3 = V \\\\ &\\Longrightarrow x = y = z = V^{1/3} \\end{aligned}",
      },
      {
        kind: "paragraph",
        text: "Every stationary box must therefore be a cube. To classify it, compute the second partial derivatives on the positive quadrant:",
      },
      {
        kind: "equation",
        tex: "S_{xx} = \\frac{4V}{x^3}, \\qquad S_{yy} = \\frac{4V}{y^3}, \\qquad S_{xy} = 2",
      },
      {
        kind: "paragraph",
        text: "At the critical point x = y = V^(1/3), the Hessian is positive definite by Sylvester's criterion:",
      },
      {
        kind: "equation",
        tex: "\\begin{aligned} S_{xx} &= 4 > 0, \\quad S_{yy} = 4 \\\\ D &= S_{xx}S_{yy} - (S_{xy})^2 \\\\ &= 16 - 4 = 12 > 0 \\end{aligned}",
      },
      {
        kind: "paragraph",
        text: "So the cube is a local minimum. For a global statement, S → ∞ at the boundary of the positive quadrant, and AM–GM gives:",
      },
      {
        kind: "equation",
        tex: "\\begin{aligned} S &= 2\\left(xy + \\frac{V}{x} + \\frac{V}{y}\\right) \\\\ &\\ge 6\\left(xy \\cdot \\frac{V}{x} \\cdot \\frac{V}{y}\\right)^{1/3} = 6V^{2/3} \\end{aligned}",
      },
      {
        kind: "paragraph",
        text: "with equality exactly when xy = V/x = V/y, that is x = y = z = V^(1/3). The cube is the unique global minimizer among rectangular boxes:",
      },
      {
        kind: "equation",
        tex: "S_{\\text{cube,min}} = 6V^{2/3} = 6a^2, \\qquad a = V^{1/3}",
      },
    ],
  },
  cylinder: {
    title: "Closed cylinder — both caps included",
    shortLabel: "Cylinder",
    badge: "02",
    summary:
      "Eliminate h, include the two circular ends, and show S''(r) > 0 everywhere so the critical point is the global minimum.",
    steps: [
      {
        kind: "paragraph",
        text: "A closed cylinder has volume V = πr²h and total surface area equal to two circular caps plus the curved side.",
      },
      {
        kind: "equation",
        tex: "\\begin{aligned} V &= \\pi r^2 h \\;\\Longrightarrow\\; h = \\frac{V}{\\pi r^2} \\\\ S(r) &= 2\\pi r^2 + 2\\pi r h \\\\ &= 2\\pi r^2 + \\frac{2V}{r} \\end{aligned}",
      },
      {
        kind: "paragraph",
        text: "Differentiate with respect to r for r > 0 and set the derivative to zero.",
      },
      {
        kind: "equation",
        tex: "\\begin{aligned} S'(r) &= 4\\pi r - \\frac{2V}{r^2} = 0 \\\\ &\\Longrightarrow 4\\pi r^3 = 2V \\\\ &\\Longrightarrow r = \\left(\\frac{V}{2\\pi}\\right)^{1/3} \\end{aligned}",
      },
      {
        kind: "paragraph",
        text: "The matching height is twice the radius — the height equals the diameter.",
      },
      {
        kind: "equation",
        tex: "h = \\frac{V}{\\pi r^2} = \\frac{2\\pi r^3}{\\pi r^2} = 2r",
      },
      {
        kind: "paragraph",
        text: "For every r > 0 the second derivative is positive, so S is strictly convex on (0, ∞) and the unique critical point is the global minimum.",
      },
      {
        kind: "equation",
        tex: "\\begin{aligned} S''(r) &= 4\\pi + \\frac{4V}{r^3} > 0 \\\\ S''\\!\\left((V/2\\pi)^{1/3}\\right) &= 12\\pi > 0 \\end{aligned}",
      },
      {
        kind: "paragraph",
        text: "Because S(r) → ∞ as r → 0⁺ and as r → ∞, the minimum is global. Substituting h = 2r gives the closed-form minimum:",
      },
      {
        kind: "equation",
        tex: "\\begin{aligned} S_{\\text{cyl,min}} &= 2\\pi r^2 + 2\\pi r(2r) = 6\\pi r^2 \\\\ &= (54\\pi)^{1/3}V^{2/3} \\end{aligned}",
      },
    ],
  },
  sphere: {
    title: "Sphere — a fixed-volume candidate",
    shortLabel: "Sphere",
    badge: "03",
    summary:
      "Once V is fixed, no shape parameter remains. The radius is forced, and the area enters the comparison as a candidate formula.",
    steps: [
      {
        kind: "paragraph",
        text: "The volume constraint fixes the only geometric parameter of a sphere.",
      },
      {
        kind: "equation",
        tex: "V = \\tfrac{4}{3}\\pi r^3 \\;\\Longrightarrow\\; r = \\left(\\frac{3V}{4\\pi}\\right)^{1/3}",
      },
      {
        kind: "paragraph",
        text: "Unlike the box and the cylinder, there is no remaining variable to differentiate. Substituting r into S = 4πr² gives:",
      },
      {
        kind: "equation",
        tex: "\\begin{aligned} S_{\\text{sphere}} &= 4\\pi r^2 = 4\\pi\\left(\\frac{3V}{4\\pi}\\right)^{2/3} \\\\ &= (36\\pi)^{1/3}V^{2/3} \\end{aligned}",
      },
      {
        kind: "paragraph",
        text: "Differentiating the fixed-volume radius is not a minimization proof over shapes. The sphere is therefore labeled a fixed-volume candidate: its advantage is established by direct comparison, and its optimality among all closed surfaces is the separate isoperimetric theorem.",
      },
    ],
  },
  comparison: {
    title: "All three shapes — one ordering for every V > 0",
    shortLabel: "Comparison",
    badge: "04",
    summary:
      "Factoring out V^(2/3) reduces the entire competition to three constants: 36π < 54π < 216.",
    steps: [
      {
        kind: "paragraph",
        text: "Each minimum has the form S = k · V^(2/3). Writing the cube's constant as 6 = 216^(1/3):",
      },
      {
        kind: "equation",
        tex: "\\begin{aligned} S_{\\text{sphere}} &= (36\\pi)^{1/3}V^{2/3} \\\\ S_{\\text{cyl}} &= (54\\pi)^{1/3}V^{2/3} \\\\ S_{\\text{cube}} &= 216^{1/3}V^{2/3} \\end{aligned}",
      },
      {
        kind: "paragraph",
        text: "Since 0 < 36π < 54π < 216 (the last inequality is equivalent to π < 4), the ordering is strict for every positive volume:",
      },
      {
        kind: "equation",
        tex: "S_{\\text{sphere}} < S_{\\text{cyl}} < S_{\\text{cube}} \\qquad \\text{for all } V > 0",
      },
      {
        kind: "paragraph",
        text: "The percentage gaps between the shapes are therefore scale-invariant — they do not depend on V.",
      },
      {
        kind: "equation",
        tex: "\\begin{aligned} \\frac{S_{\\text{cyl}}}{S_{\\text{sphere}}} &= \\left(\\frac{3}{2}\\right)^{1/3} \\approx 1.1447 \\\\ \\frac{S_{\\text{cube}}}{S_{\\text{sphere}}} &= \\left(\\frac{6}{\\pi}\\right)^{1/3} \\approx 1.2407 \\end{aligned}",
      },
      {
        kind: "equation",
        tex: "\\frac{S_{\\text{cube}}}{S_{\\text{cyl}}} = \\left(\\frac{4}{\\pi}\\right)^{1/3} \\approx 1.0839",
      },
      {
        kind: "paragraph",
        text: "Scope: this proves the ranking only among the cube, closed cylinder, and sphere. The classical isoperimetric theorem — the sphere uniquely minimizes surface area among all sufficiently regular closed surfaces of a given volume — is a stronger, separate result that we cite rather than claim to prove by differentiation.",
      },
    ],
  },
};

export const DERIVATION_ORDER: DerivationId[] = ["cube", "cylinder", "sphere", "comparison"];

/** Percentage gaps derived from the exact constants (not hardcoded answers). */
export function exactShapeGaps(): {
  cylinderVsSphere: number;
  cubeVsSphere: number;
  cubeVsCylinder: number;
} {
  const sphere = Math.cbrt(36 * Math.PI);
  const cylinder = Math.cbrt(54 * Math.PI);
  const cube = 6;
  return {
    cylinderVsSphere: (cylinder / sphere - 1) * 100,
    cubeVsSphere: (cube / sphere - 1) * 100,
    cubeVsCylinder: (cube / cylinder - 1) * 100,
  };
}
