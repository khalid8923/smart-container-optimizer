"use client";

import dynamic from "next/dynamic";
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ShapeId } from "@/types/optimization";
import { isWebGLAvailable } from "./webgl";
import { StaticShapeFallback } from "./StaticShapeFallback";

const ShapeCanvas = dynamic(
  () => import("./ShapeCanvas").then((mod) => mod.ShapeCanvas),
  {
    ssr: false,
    loading: () => <SceneSkeleton />,
  },
);

interface SceneErrorBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
  onError: () => void;
}

class SceneErrorBoundary extends Component<SceneErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export function SceneSkeleton() {
  return (
    <div className="scene-skeleton" aria-hidden="true">
      <span className="scene-skeleton-shape" />
      <span className="scene-skeleton-text">Preparing 3D model</span>
    </div>
  );
}

export interface LazyShapeCanvasProps {
  variant: "hero" | "card" | "result";
  /** Required for card/result variants; ignored for the hero trio. */
  shape?: ShapeId;
  volumeCm3: number;
  heroZoom?: number;
  reducedMotion?: boolean;
  /** Accessible description of the scene. */
  label: string;
}

/**
 * Lazily mounts a real WebGL scene only when it approaches the viewport.
 * Handles missing WebGL, context failures, and reduced-motion preferences with
 * a polished static SVG fallback so the page never shows an empty box.
 */
export function LazyShapeCanvas({
  variant,
  shape = "cube",
  volumeCm3,
  heroZoom = 1,
  reducedMotion = false,
  label,
}: LazyShapeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [shouldMount, setShouldMount] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let observer: IntersectionObserver | null = null;
    let rafId = 0;

    const start = () => {
      if (cancelled) return;
      const supported = isWebGLAvailable();
      setWebgl(supported);
      if (!supported) return;

      const node = containerRef.current;
      if (!node || typeof IntersectionObserver === "undefined") {
        setShouldMount(true);
        setIsVisible(true);
        return;
      }

      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          if (entry.isIntersecting) {
            setShouldMount(true);
            setIsVisible(true);
          } else {
            setIsVisible(false);
          }
        },
        { rootMargin: "260px 0px", threshold: 0.01 },
      );
      observer.observe(node);
    };

    rafId = window.requestAnimationFrame(start);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, []);

  const handleFailure = useCallback(() => setFailed(true), []);
  const useFallback = webgl === false || failed;
  const isLoading = !useFallback && (webgl === null || !shouldMount);

  return (
    <div
      ref={containerRef}
      className={`scene-root scene-root--${variant}`}
      role="img"
      aria-label={label}
      aria-busy={isLoading || undefined}
    >
      {useFallback ? (
        <StaticShapeFallback variant={variant} shape={shape} />
      ) : shouldMount ? (
        <SceneErrorBoundary
          onError={handleFailure}
          fallback={
            <div className="scene-fallback-shell">
              <StaticShapeFallback variant={variant} shape={shape} />
            </div>
          }
        >
          <ShapeCanvas
            variant={variant}
            shape={shape}
            volumeCm3={volumeCm3}
            heroZoom={heroZoom}
            reducedMotion={reducedMotion}
            paused={!isVisible}
            onFailure={handleFailure}
          />
        </SceneErrorBoundary>
      ) : (
        <SceneSkeleton />
      )}
    </div>
  );
}
