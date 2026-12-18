"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  ChartColumnBig,
  Calculator,
  GraduationCap,
  Menu,
  Shapes,
  X,
  type LucideIcon,
} from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";
import { useActiveSection } from "@/hooks/useActiveSection";

interface NavItem {
  id: "optimizer" | "results" | "mathematics";
  label: string;
  startId: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { id: "optimizer", label: "Optimizer", startId: "optimizer", icon: Calculator },
  { id: "results", label: "Results", startId: "results", icon: ChartColumnBig },
  { id: "mathematics", label: "Mathematics", startId: "mathematics", icon: BookOpen },
];

export function Header() {
  const { scrollTo } = useOptimization();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const active = useActiveSection(NAV_ITEMS);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const handleNav = (id: string) => {
    setMenuOpen(false);
    scrollTo(id);
  };

  return (
    <header className={`site-header ${scrolled ? "is-scrolled" : ""}`.trim()}>
      <div className="site-header-inner">
        <a
          className="brand"
          href="#top"
          onClick={(event) => {
            event.preventDefault();
            setMenuOpen(false);
            scrollTo("top");
          }}
          aria-label="Smart Container Optimizer — back to top"
        >
          <span className="brand-mark" aria-hidden="true">
            <Shapes size={22} strokeWidth={2.1} />
          </span>
          <span className="brand-text">
            <span className="brand-name">Smart Container</span>
            <span className="brand-sub">Optimizer</span>
          </span>
        </a>

        <nav className="desktop-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`nav-link ${isActive ? "is-active" : ""}`.trim()}
                aria-current={isActive ? "location" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  handleNav(item.id);
                }}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="header-right">
          <span className="project-badge">
            <GraduationCap size={15} strokeWidth={2.1} aria-hidden="true" />
            <span>Advanced Calculus Project</span>
          </span>
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <>
          <button
            type="button"
            className="mobile-scrim"
            aria-label="Close navigation menu"
            tabIndex={-1}
            onClick={() => setMenuOpen(false)}
          />
          <nav id="mobile-navigation" className="mobile-menu" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`mobile-nav-link ${isActive ? "is-active" : ""}`.trim()}
                  aria-current={isActive ? "location" : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    handleNav(item.id);
                  }}
                >
                  <span className="mobile-nav-icon">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <span>{item.label}</span>
                </a>
              );
            })}
            <div className="mobile-menu-badge">
              <GraduationCap size={15} aria-hidden="true" />
              <span>Advanced Calculus Project</span>
            </div>
          </nav>
        </>
      ) : null}
    </header>
  );
}
