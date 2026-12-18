import { useId } from "react";
import type { ShapeId } from "@/types/optimization";

interface StaticShapeFallbackProps {
  variant: "hero" | "card" | "result";
  shape: ShapeId;
}

/**
 * Hand-drawn-feeling inline SVG stand-ins used when WebGL is unavailable or a
 * 3D context fails. They keep the page complete and recognizable with zero
 * network or GPU requirements.
 */
export function StaticShapeFallback({ variant, shape }: StaticShapeFallbackProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `${name}-${uid}`;

  if (variant === "hero") {
    return (
      <div className="fallback-wrap fallback-wrap--hero" aria-hidden="true">
        <svg
          viewBox="0 0 400 230"
          className="fallback-svg"
          role="presentation"
          focusable="false"
        >
          <defs>
            <radialGradient id={id("fb-sphere")} cx="34%" cy="28%" r="80%">
              <stop offset="0%" stopColor="#FFF7FB" />
              <stop offset="48%" stopColor="#F8DCEB" />
              <stop offset="100%" stopColor="#E7B9D3" />
            </radialGradient>
            <linearGradient id={id("fb-cyl")} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#B9DEFA" />
              <stop offset="42%" stopColor="#EAF5FF" />
              <stop offset="100%" stopColor="#A9D3F5" />
            </linearGradient>
            <linearGradient id={id("fb-cube-left")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#C7E5FC" />
              <stop offset="100%" stopColor="#A5D0F2" />
            </linearGradient>
            <linearGradient id={id("fb-cube-right")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#D7EDFF" />
              <stop offset="100%" stopColor="#B9DEFA" />
            </linearGradient>
          </defs>

          <ellipse cx="200" cy="204" rx="168" ry="17" fill="#D7EDFF" opacity="0.55" />

          {/* Cube */}
          <g>
            <polygon points="76,84 128,56 180,84 128,112" fill="#EDF7FF" stroke="#6B98C2" strokeWidth="2.2" strokeLinejoin="round" />
            <polygon points="76,84 128,112 128,168 76,140" fill={`url(#${id("fb-cube-left")})`} stroke="#6B98C2" strokeWidth="2.2" strokeLinejoin="round" />
            <polygon points="180,84 128,112 128,168 180,140" fill={`url(#${id("fb-cube-right")})`} stroke="#6B98C2" strokeWidth="2.2" strokeLinejoin="round" />
          </g>

          {/* Sphere */}
          <g>
            <circle cx="200" cy="120" r="47" fill={`url(#${id("fb-sphere")})`} stroke="#D4A4BF" strokeWidth="2.2" />
            <path d="M156 112 C176 128 224 128 244 112" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.78" />
            <path d="M200 73 C188 92 188 148 200 167" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
          </g>

          {/* Closed cylinder */}
          <g>
            <path
              d="M270 78 L270 152 A38 14 0 0 0 346 152 L346 78 Z"
              fill={`url(#${id("fb-cyl")})`}
              stroke="#6B98C2"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <ellipse cx="308" cy="78" rx="38" ry="14" fill="#F2F9FF" stroke="#6B98C2" strokeWidth="2.2" />
            <path d="M270 152 A38 14 0 0 0 346 152" fill="none" stroke="#6B98C2" strokeWidth="2.2" />
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div className="fallback-wrap" aria-hidden="true">
      <svg
        viewBox="0 0 200 170"
        className="fallback-svg"
        role="presentation"
        focusable="false"
      >
        <defs>
          <radialGradient id={id("fb-sphere-s")} cx="34%" cy="28%" r="80%">
            <stop offset="0%" stopColor="#FFF7FB" />
            <stop offset="48%" stopColor="#F8DCEB" />
            <stop offset="100%" stopColor="#E4B5D0" />
          </radialGradient>
          <linearGradient id={id("fb-cyl-s")} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#B9DEFA" />
            <stop offset="42%" stopColor="#EAF5FF" />
            <stop offset="100%" stopColor="#A5D0F2" />
          </linearGradient>
          <linearGradient id={id("fb-cube-left-s")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C7E5FC" />
            <stop offset="100%" stopColor="#A5D0F2" />
          </linearGradient>
          <linearGradient id={id("fb-cube-right-s")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#D7EDFF" />
            <stop offset="100%" stopColor="#B9DEFA" />
          </linearGradient>
        </defs>

        <ellipse cx="100" cy="146" rx="72" ry="11" fill="#D7EDFF" opacity="0.6" />

        {shape === "cube" ? (
          <g>
            <polygon points="48,68 100,40 152,68 100,96" fill="#EDF7FF" stroke="#6B98C2" strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="48,68 100,96 100,142 48,114" fill={`url(#${id("fb-cube-left-s")})`} stroke="#6B98C2" strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="152,68 100,96 100,142 152,114" fill={`url(#${id("fb-cube-right-s")})`} stroke="#6B98C2" strokeWidth="2.4" strokeLinejoin="round" />
          </g>
        ) : null}

        {shape === "sphere" ? (
          <g>
            <circle cx="100" cy="88" r="50" fill={`url(#${id("fb-sphere-s")})`} stroke="#D4A4BF" strokeWidth="2.4" />
            <path d="M54 80 C75 97 125 97 146 80" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" opacity="0.8" />
            <path d="M100 38 C88 58 88 118 100 138" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.6" />
          </g>
        ) : null}

        {shape === "cylinder" ? (
          <g>
            <path
              d="M58 50 L58 122 A42 15 0 0 0 142 122 L142 50 Z"
              fill={`url(#${id("fb-cyl-s")})`}
              stroke="#6B98C2"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <ellipse cx="100" cy="50" rx="42" ry="15" fill="#F2F9FF" stroke="#6B98C2" strokeWidth="2.4" />
            <path d="M58 122 A42 15 0 0 0 142 122" fill="none" stroke="#6B98C2" strokeWidth="2.4" />
          </g>
        ) : null}
      </svg>
    </div>
  );
}
