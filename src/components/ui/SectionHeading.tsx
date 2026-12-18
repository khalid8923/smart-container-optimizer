import type { ReactNode } from "react";

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  titleId?: string;
  titleTabIndex?: number;
  actions?: ReactNode;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  titleId,
  titleTabIndex,
  actions,
  className = "",
}: SectionHeadingProps) {
  return (
    <div className={`section-heading section-heading--${align} ${className}`.trim()}>
      <div className="section-heading-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={titleId} tabIndex={titleTabIndex} className="section-title">
          {title}
        </h2>
        {description ? <p className="section-description">{description}</p> : null}
      </div>
      {actions ? <div className="section-heading-actions">{actions}</div> : null}
    </div>
  );
}
