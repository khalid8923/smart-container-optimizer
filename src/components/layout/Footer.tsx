"use client";

import { ArrowUp, GraduationCap, Shapes } from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";

export function Footer() {
  const { scrollTo } = useOptimization();

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <span className="footer-mark" aria-hidden="true">
            <Shapes size={18} strokeWidth={2.1} />
          </span>
          <div>
            <p className="footer-name">Smart Container Optimizer</p>
            <p className="footer-tagline">
              Surface-area optimization under a fixed volume constraint.
            </p>
          </div>
        </div>

        <div className="footer-meta">
          <p className="footer-course">
            <GraduationCap size={15} aria-hidden="true" />
            Advanced Calculus Project
          </p>
          <p className="footer-note">
            Calculations run locally in your browser. Built for learning, with real 3D
            geometry and step-by-step derivations.
          </p>
        </div>

        <button
          type="button"
          className="back-to-top"
          onClick={() => scrollTo("top")}
          aria-label="Back to top"
        >
          <ArrowUp size={18} aria-hidden="true" />
          <span>Top</span>
        </button>
      </div>
      <div className="site-footer-base">
        <p>Smart Container Optimizer · No account required · Single-page academic project</p>
      </div>
    </footer>
  );
}
