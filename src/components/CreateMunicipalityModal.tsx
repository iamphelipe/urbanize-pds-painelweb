"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";
import { BRAZILIAN_STATES } from "@/constants/brazilianStates";
import { municipalityCreateSchema } from "@/validators/apiValidator";

import { useState } from "react";

interface Municipality {
  id: string;
  name: string;
  state: string;
}

interface MunicipalityFormData {
  name: string;
  state: string;
}

interface MunicipalityModalProps {
  open: boolean;
  municipality?: Municipality | null;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (data: MunicipalityFormData) => Promise<void>;
}

export function MunicipalityModal({
  open,
  ...contentProps
}: MunicipalityModalProps) {
  if (!open) return null;

  return (
    <MunicipalityModalContent
      key={contentProps.municipality?.id ?? "new"}
      {...contentProps}
    />
  );
}

function MunicipalityModalContent({
  loading = false,
  onClose,
  onSubmit,
  municipality = null,
}: Omit<MunicipalityModalProps, "open">) {
  const [name, setName] = useState(municipality?.name ?? "");
  const [state, setState] = useState(() => {
    const savedState = municipality?.state.trim().toUpperCase() ?? "";
    return BRAZILIAN_STATES.some((code) => code === savedState)
      ? savedState
      : "";
  });
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setError("");

      if (!name.trim()) {
        setError("O nome do município é obrigatório.");
        return;
      }

      if (!state.trim()) {
        setError("O estado é obrigatório.");
        return;
      }

      const parsed = municipalityCreateSchema.safeParse({ name, state });

      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Dados inválidos.");
        return;
      }

      await onSubmit(parsed.data);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Erro ao salvar município",
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg animate-[fadeIn_0.25s_ease-out] rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              {municipality
                ? "Editar município"
                : "Cadastrar município"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {municipality
                ? "Atualize os dados da prefeitura cliente."
                : "Cadastre uma prefeitura cliente do Urbanize."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              Município
            </label>

            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={loading}
              placeholder="Ex: Goiânia"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div>
            <label htmlFor="municipality-state" className="mb-1 block text-sm font-semibold text-slate-700">
              Estado (UF)
            </label>

            <select
              id="municipality-state"
              value={state}
              onChange={(event) => setState(event.target.value)}
              disabled={loading}
              required
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            >
              <option value="" disabled>Selecione a UF</option>
              {BRAZILIAN_STATES.map((code) => (
                <option key={code} value={code}>{code}</option>
              ))}
            </select>
          </div>

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center rounded-2xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-green-700/20 transition hover:bg-green-800 disabled:opacity-60"
            >
              {loading ? (
                <LoadingSpinner
                  size="sm"
                  tone="light"
                  label="Salvando município"
                />
              ) : municipality ? (
                "Salvar alterações"
              ) : (
                "Cadastrar"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
