"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useId, useState, type ReactNode } from "react";
import { birthDateMinimum, birthDateSchema, birthDateToday } from "@/validators/birthDateValidator";
import type { UpdateUserData, User } from "@/types/user";

interface EditUserModalProps {
  open: boolean;
  user: User | null;
  loading?: boolean;
  canEditEmail?: boolean;
  covered?: boolean;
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
  canEditEmail = false,
  covered = false,
  accessActions,
  onClose,
  onSubmit,
}: Omit<EditUserModalProps, "open"> & { user: User }) {
  const [name, setName] = useState(user.name ?? "");
  const emailId = useId();
  const [email, setEmail] = useState(user.email);
  const [confirmedEmail, setConfirmedEmail] = useState(false);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [birthDate, setBirthDate] = useState(
    user.birthDate ? user.birthDate.slice(0, 10) : "",
  );
  const [error, setError] = useState("");
  const emailChanged = canEditEmail && email.trim().toLowerCase() !== user.email.trim().toLowerCase();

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
      const cleanPhone = phone.replace(/\D/g, "");
      const nameChanged = name.trim() !== user.name;
      const phoneChanged = cleanPhone !== (user.phone ?? "").replace(/\D/g, "");
      const birthDateChanged = birthDate !== (user.birthDate?.slice(0, 10) ?? "");
      if ((!emailChanged || nameChanged) && !name.trim()) {
        setError("O nome é obrigatório.");
        return;
      }

      if ((!emailChanged || nameChanged) && name.trim().length < 3) {
        setError("O nome deve ter pelo menos 3 caracteres.");
        return;
      }

      if ((!emailChanged || phoneChanged) && !cleanPhone) {
        setError("O telefone é obrigatório.");
        return;
      }

      if ((!emailChanged || phoneChanged) && cleanPhone.length < 10) {
        setError("Informe um telefone válido.");
        return;
      }

      if ((!emailChanged || birthDateChanged) && !birthDate) {
        setError("A data de nascimento é obrigatória.");
        return;
      }

      const parsedBirthDate = (!emailChanged || birthDateChanged) && birthDate ? birthDateSchema.safeParse(birthDate) : null;
      if (parsedBirthDate && !parsedBirthDate.success) {
        setError(parsedBirthDate.error.issues[0].message);
        return;
      }

      if (emailChanged && !confirmedEmail) {
        setError("Confirme que o novo e-mail pertence ao titular da conta.");
        return;
      }
      await onSubmit({
        ...((!emailChanged || nameChanged) && { name: name.trim() }),
        ...((!emailChanged || phoneChanged) && cleanPhone && { phone: cleanPhone }),
        ...((!emailChanged || birthDateChanged) && birthDate && { birthDate }),
        ...(emailChanged && { email: email.trim().toLowerCase(), confirmEmailChange: true as const }),
      });
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Erro ao atualizar usuário",
      );
    }
  }

  return (
    <div
      inert={covered}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-sm ${covered ? "invisible" : ""}`}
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
            <label htmlFor={`${emailId}-name`} className="text-sm font-semibold text-slate-700">Nome</label>

            <input
              id={`${emailId}-name`}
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

          {canEditEmail && (
            <div>
              <label htmlFor={emailId} className="text-sm font-semibold text-slate-700">E-mail de acesso</label>
              <input id={emailId} type="email" autoComplete="off" required maxLength={180} value={email}
                onChange={(event) => { setEmail(event.target.value); setConfirmedEmail(false); }}
                disabled={loading} aria-describedby={`${emailId}-hint`}
                className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60" />
              <p id={`${emailId}-hint`} className="mt-1 text-xs text-slate-500">O usuário usará o novo endereço para entrar. As sessões abertas serão encerradas.</p>
              {emailChanged && (
                <label className="mt-2 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/50 dark:text-green-200">
                  <input type="checkbox" required checked={confirmedEmail} disabled={loading}
                    onChange={(event) => setConfirmedEmail(event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-green-700" />
                  Confirmei que o novo e-mail pertence ao titular da conta.
                </label>
              )}
            </div>
          )}
          <div>
            <label htmlFor={`${emailId}-phone`} className="text-sm font-semibold text-slate-700">
              Telefone
            </label>

            <input
              id={`${emailId}-phone`}
              value={phone}
              onChange={(event) => setPhone(formatPhone(event.target.value))}
              disabled={loading}
              placeholder="Ex: (62) 99999-9999"
              className="mt-1 w-full text-gray-700 rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div>
            <label htmlFor={`${emailId}-birth`} className="text-sm font-semibold text-slate-700">
              Data de nascimento
            </label>

            <input
              id={`${emailId}-birth`}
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
              disabled={loading || (emailChanged && !confirmedEmail)}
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
