"use client";

import { useLayoutEffect, type ReactNode } from "react";

export function LoginThemeBoundary({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "light";

    return () => {
      const storedTheme = window.localStorage.getItem("urbanize-theme");
      const dashboardTheme =
        storedTheme === "light" || storedTheme === "dark"
          ? storedTheme
          : "light";

      document.documentElement.classList.toggle(
        "dark",
        dashboardTheme === "dark",
      );
      document.documentElement.style.colorScheme = dashboardTheme;
    };
  }, []);

  return <>{children}</>;
}
