import { Box, Circle, Cylinder, type LucideIcon } from "lucide-react";
import type { ShapeId } from "@/types/optimization";

export const SHAPE_ICONS: Record<ShapeId, LucideIcon> = {
  cube: Box,
  cylinder: Cylinder,
  sphere: Circle,
};

export const SHAPE_ICON_LABELS: Record<ShapeId, string> = {
  cube: "Cube icon",
  cylinder: "Cylinder icon",
  sphere: "Sphere icon",
};

interface ShapeGlyphProps {
  shape: ShapeId;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function ShapeGlyph({ shape, size = 18, strokeWidth = 2, className }: ShapeGlyphProps) {
  const Icon = SHAPE_ICONS[shape];
  return (
    <Icon
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      aria-hidden="true"
      focusable="false"
    />
  );
}
