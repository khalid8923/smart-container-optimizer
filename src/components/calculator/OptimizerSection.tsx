"use client";

import { SectionHeading } from "@/components/ui/SectionHeading";
import { VolumeCalculator } from "./VolumeCalculator";
import { ShapeSelector } from "./ShapeSelector";

export function OptimizerSection() {
  return (
    <section id="optimizer" className="section optimizer-section" aria-labelledby="optimizer-heading">
      <div className="container">
        <SectionHeading
          eyebrow="01 · Optimizer"
          titleId="optimizer-heading"
          title={
            <>
              Set the volume. <span className="title-accent">Watch the shapes adapt.</span>
            </>
          }
          description="Enter the volume your container must hold, then choose which shapes to compare. Every result, model, and chart recalculates as you type."
        />

        <div className="optimizer-panel">
          <VolumeCalculator />
          <ShapeSelector />
        </div>
      </div>
    </section>
  );
}
