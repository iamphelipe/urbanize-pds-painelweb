"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

export function ScrollToTopButton() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => {
      const scrollableHeight = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        0,
      );

      const halfwayPoint = scrollableHeight / 2;

      setIsVisible(
        scrollableHeight > 0 && window.scrollY >= halfwayPoint,
      );
    };

    updateVisibility();

    window.addEventListener("scroll", updateVisibility, {
      passive: true,
    });
    window.addEventListener("resize", updateVisibility);

    return () => {
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("resize", updateVisibility);
    };
  }, []);

  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <button
      type="button"
      aria-hidden={!isVisible}
      aria-label="Voltar ao topo da página"
      tabIndex={isVisible ? 0 : -1}
      title="Voltar ao topo"
      onClick={scrollToTop}
      className={`fixed bottom-6 right-6 z-50 hidden h-13 w-13 items-center justify-center rounded-full border border-emerald-300/30 bg-slate-950 text-emerald-300 shadow-2xl shadow-slate-950/30 transition duration-300 hover:-translate-y-1 hover:bg-emerald-500 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400 md:flex ${
        isVisible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <ArrowUp aria-hidden="true" className="h-5 w-5" />
    </button>
  );
}
