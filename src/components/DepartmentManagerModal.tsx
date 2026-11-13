"use client";

import { birthDateMinimum, birthDateSchema, birthDateToday } from "@/validators/birthDateValidator";
import { isValidCpf } from "@/lib/cpf";
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";

import { formatCpf, formatPhone, onlyNumbers } from "@/utils/format";

import type { CreateDepartmentManagerData } from "@/services/departmentManagerService";
import type { Department } from "@/types/department";

interface DepartmentManagerModalProps {
  open: boolean;
  department: Department | null;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (data: CreateDepartmentManagerData) => Promise<void>;
}

export function DepartmentManagerModal({
  open,
  department,
  ...contentProps
}: DepartmentManagerModalProps) {
  if (!open || !department) return null;

  return (
    <DepartmentManagerModalContent
      key={department.id}
      department={department}
      {...contentProps}
    />
  );
}

function DepartmentManagerModalContent({
  department,
  loading = false,
  onClose,
  onSubmit,
}: Omit<DepartmentManagerModalProps, "open"> & {
  department: Department;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setError("");

      const normalizedName = name.trim();
      const normalizedEmail = email.trim().toLowerCase();
      const normalizedPhone = onlyNumbers(phone);
      const normalizedCpf = onlyNumbers(cpf);
      if (birthDate) {
        const dateResult = birthDateSchema.safeParse(birthDate);
        if (!dateResult.success) {
          setError(dateResult.error.issues[0].message);
          return;
        }
      }

      if (normalizedName.length < 2) {
        setError("O nome deve ter pelo menos 2 caracteres.");
        return;
      }

      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
      ) {
        setError("Informe um e-mail válido.");
        return;
      }

      if (Array.from(password).length < 15) {
        setError("A senha deve ter no mínimo 15 caracteres.");
        return;
      }

      if (new TextEncoder().encode(password).length > 72) {
        setError("A senha deve ter no máximo 72 bytes em UTF-8.");
        return;
      }

      if (!passwordConfirmation) {
        setError("Confirme a senha inicial.");
        return;
      }

      if (password !== passwordConfirmation) {
        setError("As senhas não coincidem.");
        return;
      }

      if (!isValidCpf(normalizedCpf)) {
        setError("Informe um CPF válido.");
        return;
      }

      await onSubmit({
        name: normalizedName,
        email: normalizedEmail,
        password,
        cpf: normalizedCpf,
        ...(normalizedPhone && {
          phone: normalizedPhone,
        }),
        ...(birthDate && {
          birthDate,
        }),
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Erro ao cadastrar responsável de secretaria",
      );
    }
  }

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="department-manager-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-green-700">
              {department.name}
            </p>

            <h2
              id="department-manager-modal-title"
              className="mt-1 text-2xl font-bold text-slate-800"
            >
              Cadastrar responsável
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Crie uma conta individual para a pessoa responsável
              pela Secretaria.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Fechar modal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid gap-4 md:grid-cols-2"
        >
          <div>
            <label
              htmlFor="department-manager-name"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Nome completo
            </label>

            <input
              id="department-manager-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={loading}
              maxLength={120}
              autoFocus
              autoComplete="name"
              placeholder="Nome do responsável"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="department-manager-email"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              E-mail
            </label>

            <input
              id="department-manager-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
              maxLength={180}
              autoComplete="email"
              placeholder="responsavel@prefeitura.gov.br"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="department-manager-password"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Senha inicial
            </label>

            <input
              id="department-manager-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={loading}
              autoComplete="new-password"
              placeholder="Mínimo de 15 caracteres"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />

            <p className="mt-1 text-xs text-slate-400">
              Use pelo menos 15 caracteres e evite senhas comuns.
            </p>
          </div>

          <div>
            <label
              htmlFor="department-manager-password-confirmation"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Confirmar senha
            </label>

            <input
              id="department-manager-password-confirmation"
              type="password"
              value={passwordConfirmation}
              onChange={(event) =>
                setPasswordConfirmation(event.target.value)
              }
              disabled={loading}
              autoComplete="new-password"
              placeholder="Digite a senha novamente"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />

            {passwordConfirmation && password !== passwordConfirmation && (
              <p className="mt-1 text-xs font-medium text-red-600">
                As senhas não coincidem.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="department-manager-phone"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Telefone
              <span className="ml-1 font-normal text-slate-400">
                (opcional)
              </span>
            </label>

            <input
              id="department-manager-phone"
              type="tel"
              value={phone}
              onChange={(event) =>
                setPhone(formatPhone(event.target.value))
              }
              disabled={loading}
              autoComplete="tel"
              placeholder="(62) 99999-9999"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="department-manager-cpf"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              CPF
            </label>

            <input
              id="department-manager-cpf"
              type="text"
              inputMode="numeric"
              value={cpf}
              onChange={(event) =>
                setCpf(formatCpf(event.target.value))
              }
              disabled={loading}
              placeholder="000.000.000-00"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="department-manager-birth-date"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Data de nascimento
              <span className="ml-1 font-normal text-slate-400">
                (opcional)
              </span>
            </label>

            <input
              id="department-manager-birth-date"
              type="date"
              max={birthDateToday()}
              min={birthDateMinimum()}
              value={birthDate}
              onChange={(event) => setBirthDate(event.target.value)}
              disabled={loading}
              autoComplete="bday"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div className="md:col-span-2">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              A senha não será exibida novamente. Entregue as
              credenciais diretamente ao responsável por um canal
              seguro.
            </div>
          </div>

          {error && (
            <div className="md:col-span-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2 md:col-span-2">

            <button
              type="submit"
              disabled={loading}
              className="rounded-2xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-green-700/20 transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <LoadingSpinner
                  size="sm"
                  tone="light"
                  label="Cadastrando responsável"
                />
              ) : (
                "Cadastrar responsável"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
