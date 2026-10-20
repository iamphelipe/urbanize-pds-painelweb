"use client";

import { useTheme } from "@/components/ThemeProvider";

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark
    ? "Alternar para tema claro"
    : "Alternar para tema escuro";
  const text = isDark ? "Escuro" : "Claro";

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isDark}
      onClick={toggleTheme}
      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-green-200 hover:bg-green-50 hover:text-green-700 focus:outline-none focus:ring-4 focus:ring-green-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-green-700 dark:hover:bg-slate-800 dark:hover:text-green-300 dark:focus:ring-green-900/50"
    >
      <span
        aria-hidden="true"
        className="relative flex h-5 w-9 items-center rounded-full bg-slate-200 p-0.5 transition dark:bg-green-700"
      >
        <span
          className={`h-4 w-4 rounded-full bg-white shadow transition ${
            isDark ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </span>

      <span className={compact ? "sr-only" : ""}>
        {text}
      </span>
    </button>
  );
}
