"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, type ReactNode } from "react";
import { birthDateMinimum, birthDateSchema, birthDateToday } from "@/validators/birthDateValidator";
import type { UpdateUserData, User } from "@/types/user";

interface EditUserModalProps {
  open: boolean;
  user: User | null;
  loading?: boolean;
  accessActions?: ReactNode;
  onClose: () => void;
  onSubmit: (data: UpdateUserData) => Promise<void>;
}

export function EditUserModal({
  open,
  user,
  ...contentProps
}: EditUserModalProps) {
  if (!open || !user) return null;

  return (
    <EditUserModalContent
      key={user.id}
      user={user}
      {...contentProps}
    />
  );
}

function EditUserModalContent({
  user,
  loading = false,
  accessActions,
  onClose,
  onSubmit,
}: Omit<EditUserModalProps, "open"> & { user: User }) {
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [birthDate, setBirthDate] = useState(
    user.birthDate ? user.birthDate.slice(0, 10) : "",
  );
  const [error, setError] = useState("");

  function formatPhone(value: string) {
    const numbers = value.replace(/\D/g, "").slice(0, 11);

    if (numbers.length <= 10) {
      return numbers.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3");
    }

    return numbers.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setError("");
      if (!name.trim()) {
        setError("O nome é obrigatório.");
        return;
      }

      if (name.trim().length < 3) {
        setError("O nome deve ter pelo menos 3 caracteres.");
        return;
      }

      if (!phone.trim()) {
        setError("O telefone é obrigatório.");
        return;
      }

      if (phone.trim().length < 10) {
        setError("Informe um telefone válido.");
        return;
      }

      if (!birthDate) {
        setError("A data de nascimento é obrigatória.");
        return;
      }

      const parsedBirthDate = birthDateSchema.safeParse(birthDate);
      if (!parsedBirthDate.success) {
        setError(parsedBirthDate.error.issues[0].message);
        return;
      }

      await onSubmit({
        name: name.trim(),
        phone: phone.replace(/\D/g, ""),
        birthDate,
      });
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Erro ao atualizar usuário",
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        role="dialog" aria-modal="true" aria-labelledby="edit-user-title"
        className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto animate-[fadeIn_0.25s_ease-out] rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 id="edit-user-title" className="text-2xl font-bold text-slate-800">
              Editar usuário
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Atualize os dados principais deste usuário.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-semibold text-slate-700">Nome</label>

            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={loading}
              maxLength={80}
              className="mt-1 w-full text-gray-700 rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
            <p className="mt-1 text-right text-xs text-slate-400">
              {name.length}/80 caracteres
            </p>
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">
              Telefone
            </label>

            <input
              value={phone}
              onChange={(event) => setPhone(formatPhone(event.target.value))}
              disabled={loading}
              placeholder="Ex: (62) 99999-9999"
              className="mt-1 w-full text-gray-700 rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">
              Data de nascimento
            </label>

            <input
              type="date"
              max={birthDateToday()}
              min={birthDateMinimum()}
              value={birthDate}
              onChange={(event) => setBirthDate(event.target.value)}
              disabled={loading}
              className="mt-1 w-full text-gray-700 rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>
          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">

            <button
              type="submit"
              disabled={loading}
              className="rounded-2xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-green-700/20 transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <LoadingSpinner
                  size="sm"
                  tone="light"
                  label="Salvando alterações"
                />
              ) : (
                "Salvar alterações"
              )}
            </button>
          </div>
        </form>
        {accessActions}
      </div>
    </div>
  );
}
