"use client";

import type {
  AnchorHTMLAttributes,
  MouseEvent,
  ReactNode,
} from "react";

interface SmoothAnchorProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: `#${string}`;
  children: ReactNode;
}

function easeInOutCubic(progress: number) {
  return progress < 0.5
    ? 4 * progress * progress * progress
    : 1 - Math.pow(-2 * progress + 2, 3) / 2;
}

export function SmoothAnchor({
  href,
  children,
  onClick,
  ...props
}: SmoothAnchorProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);

    if (event.defaultPrevented) {
      return;
    }

    const targetId = decodeURIComponent(href.replace("#", ""));
    const targetElement = document.getElementById(targetId);

    if (!targetElement) {
      return;
    }

    event.preventDefault();

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const headerOffset = 96;
    const startPosition = window.scrollY;
    const targetPosition =
      targetElement.getBoundingClientRect().top + window.scrollY - headerOffset;
    const distance = targetPosition - startPosition;

    if (prefersReducedMotion) {
      window.scrollTo({ top: targetPosition, behavior: "auto" });
      window.history.pushState(null, "", href);
      return;
    }

    const duration = 950;
    let startTime: number | null = null;

    function animateScroll(currentTime: number) {
      if (startTime === null) {
        startTime = currentTime;
      }

      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeInOutCubic(progress);

      window.scrollTo(0, startPosition + distance * easedProgress);

      if (progress < 1) {
        window.requestAnimationFrame(animateScroll);
        return;
      }

      window.history.pushState(null, "", href);
    }

    window.requestAnimationFrame(animateScroll);
  }

  return (
    <a href={href} onClick={handleClick} {...props}>
      {children}
    </a>
  );
}
