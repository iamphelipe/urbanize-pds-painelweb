"use client";

import {
  type MouseEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from "react";

import { LoadingSpinner } from "@/components/LoadingSpinner";

type ConfirmModalVariant = "danger" | "success" | "warning" | "info";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmText?: string;
  cancelText?: string;
  loadingText?: string;
  loading?: boolean;
  variant?: ConfirmModalVariant;
  onConfirm: () => void;
  onClose: () => void;
}

const variantStyles: Record<
  ConfirmModalVariant,
  {
    icon: string;
    iconClassName: string;
    buttonClassName: string;
  }
> = {
  danger: {
    icon: "⚠",
    iconClassName: "bg-red-100 text-red-700",
    buttonClassName:
      "bg-red-600 shadow-red-600/20 hover:bg-red-700 hover:shadow-red-600/30",
  },
  success: {
    icon: "✓",
    iconClassName: "bg-emerald-100 text-emerald-700",
    buttonClassName:
      "bg-emerald-700 shadow-emerald-700/20 hover:bg-emerald-800 hover:shadow-emerald-700/30",
  },
  warning: {
    icon: "↗",
    iconClassName: "bg-amber-100 text-amber-700",
    buttonClassName:
      "bg-amber-600 shadow-amber-600/20 hover:bg-amber-700 hover:shadow-amber-600/30",
  },
  info: {
    icon: "i",
    iconClassName: "bg-blue-100 text-blue-700",
    buttonClassName:
      "bg-blue-700 shadow-blue-700/20 hover:bg-blue-800 hover:shadow-blue-700/30",
  },
};

export function ConfirmModal({
  open,
  title,
  description,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  loadingText = "Processando...",
  loading = false,
  variant = "danger",
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const loadingRef = useRef(loading);

  useEffect(() => {
    onCloseRef.current = onClose;
    loadingRef.current = loading;
  }, [loading, onClose]);

  useEffect(() => {
    if (!open) return;

    const previouslyFocusedElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      cancelButtonRef.current?.focus();
    }, 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (!loadingRef.current) {
          onCloseRef.current();
        }

        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements =
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );

      if (!focusableElements || focusableElements.length === 0) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocusedElement?.focus();
    };
  }, [open]);

  if (!open) return null;

  const styles = variantStyles[variant];

  function handleBackdropMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget && !loading) {
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 px-4 py-6 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]"
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        aria-busy={loading}
        className="max-h-[calc(100vh-3rem)] w-full max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-white p-6 shadow-2xl animate-[fadeIn_0.25s_ease-out]"
      >
        <div className="flex items-start gap-4">
          <div
            aria-hidden="true"
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold ${styles.iconClassName}`}
          >
            {styles.icon}
          </div>

          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-xl font-bold text-slate-900"
            >
              {title}
            </h2>

            <div
              id={descriptionId}
              className="mt-2 text-sm leading-6 text-slate-600"
            >
              {description}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onClose}
            disabled={loading}
            className="w-full rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex w-full items-center justify-center rounded-2xl px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${styles.buttonClassName}`}
          >
            {loading ? (
              <LoadingSpinner
                size="sm"
                tone="light"
                label={loadingText}
              />
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
