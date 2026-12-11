"use client";

import { X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

export const userDialogButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:cursor-not-allowed disabled:opacity-55";
export const userDialogSecondaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:cursor-not-allowed disabled:opacity-55";
export const userDialogInput = "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-base text-slate-800 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/25";

export function UserManagementDialog({ title, description, icon: Icon, onClose, busy, children, footer }: {
  title: string;
  description: string;
  icon: LucideIcon;
  onClose: () => void;
  busy?: boolean;
  children: ReactNode;
  footer: ReactNode;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white p-0 text-slate-800 shadow-2xl shadow-slate-950/20 backdrop:bg-slate-950/55 backdrop:backdrop-blur-sm">
      <div className="flex max-h-[calc(100dvh-2rem)] min-h-0 flex-col">
        <header className="flex shrink-0 items-start gap-3 border-b border-slate-200 bg-slate-50 p-4 sm:gap-4 sm:px-6 sm:py-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300 sm:size-12">
            <Icon aria-hidden="true" className="size-5 sm:size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={`${id}-title`} className="text-lg font-bold leading-tight sm:text-xl">{title}</h2>
            <p id={`${id}-description`} className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
          </div>
          <button type="button" aria-label="Fechar modal" disabled={busy} onClick={onClose}
            className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-green-600 disabled:opacity-50">
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">{children}</div>
        <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">{footer}</footer>
      </div>
    </dialog>
  );
}
