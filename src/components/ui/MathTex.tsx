import katex from "katex";

interface MathTexProps {
  tex: string;
  display?: boolean;
  className?: string;
}

/**
 * Renders a TeX expression with KaTeX. The HTML is generated locally from
 * trusted constant strings in this codebase — no user input reaches KaTeX.
 */
export function MathTex({ tex, display = false, className = "" }: MathTexProps) {
  const html = katex.renderToString(tex, {
    displayMode: display,
    throwOnError: false,
    strict: "ignore",
    output: "html",
    trust: false,
  });

  if (display) {
    return (
      <div
        className={`math-display ${className}`.trim()}
        // Trusted static TeX rendered locally by KaTeX; no user input reaches it.
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={`math-inline ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
