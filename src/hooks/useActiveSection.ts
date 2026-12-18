"use client";

import { useEffect, useState } from "react";

interface NavSection {
  id: string;
  /** Element whose top position marks the start of this nav group. */
  startId: string;
}

/**
 * Lightweight scroll spy: picks the last nav group whose section start has
 * crossed the sticky header. No observers per section, no layout thrash.
 */
export function useActiveSection(sections: NavSection[], headerOffset = 128): string {
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const threshold = window.scrollY + headerOffset;
      let current = "";
      for (const section of sections) {
        const el = document.getElementById(section.startId);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (top <= threshold) current = section.id;
      }
      setActive((prev) => (prev === current ? prev : current));
    };

    const schedule = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [sections, headerOffset]);

  return active;
}
