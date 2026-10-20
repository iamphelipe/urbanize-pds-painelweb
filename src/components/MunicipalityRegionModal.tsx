"use client";

import { useState } from "react";

import { LoadingSpinner } from "@/components/LoadingSpinner";
import type { MunicipalityRegion } from "@/types/municipalityRegion";

interface MunicipalityRegionFormData {
  name: string;
}

interface MunicipalityRegionModalProps {
  open: boolean;
  region?: MunicipalityRegion | null;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (
    data: MunicipalityRegionFormData,
  ) => Promise<void>;
}

export function MunicipalityRegionModal({
  open,
  ...contentProps
}: MunicipalityRegionModalProps) {
  if (!open) return null;

  return (
    <MunicipalityRegionModalContent
      key={contentProps.region?.id ?? "new"}
      {...contentProps}
    />
  );
}

function MunicipalityRegionModalContent({
  region = null,
  loading = false,
  onClose,
  onSubmit,
}: Omit<MunicipalityRegionModalProps, "open">) {
  const [name, setName] = useState(
    region?.name ?? "",
  );

  const [error, setError] = useState("");

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    try {
      setError("");

      const normalizedName = name
        .trim()
        .replace(/\s+/g, " ");

      if (normalizedName.length < 2) {
        setError(
          "O nome do distrito deve ter pelo menos 2 caracteres.",
        );
        return;
      }

      if (normalizedName.length > 120) {
        setError(
          "O nome do distrito deve ter no máximo 120 caracteres.",
        );
        return;
      }

      await onSubmit({
        name: normalizedName,
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Erro ao salvar distrito.",
      );
    }
  }

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="municipality-region-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg animate-[fadeIn_0.25s_ease-out] rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              id="municipality-region-modal-title"
              className="text-2xl font-bold text-slate-800 dark:text-slate-100"
            >
              {region
                ? "Editar distrito"
                : "Cadastrar distrito"}
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {region
                ? "Atualize o nome deste distrito municipal."
                : "Cadastre um distrito pertencente ao seu município."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Fechar modal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <div>
            <label
              htmlFor="municipality-region-name"
              className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Nome do distrito
            </label>

            <input
              id="municipality-region-name"
              type="text"
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              disabled={loading}
              maxLength={120}
              autoFocus
              placeholder="Ex: Morro de São João"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-900/40"
            />

            <p className="mt-1 text-right text-xs text-slate-400">
              {name.length}/120
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex min-w-32 items-center justify-center rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-green-600/20 transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <LoadingSpinner
                  size="sm"
                  label="Salvando distrito"
                />
              ) : region ? (
                "Salvar alterações"
              ) : (
                "Cadastrar distrito"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}