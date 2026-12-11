"use client";

import { birthDateMinimum, birthDateSchema, birthDateToday } from "@/validators/birthDateValidator";
import { isValidCpf } from "@/lib/cpf";
import { PasswordVisibilityButton } from "@/components/PasswordVisibilityButton";
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createExecutor,
  type CreateExecutorData,
} from "@/services/executorService";
import { formatCpf, formatPhone, onlyNumbers } from "@/utils/format";

interface CreateExecutorModalProps {
  departmentId?: string;
  isOpen: boolean;
  onClose: () => void;
}

export function CreateExecutorModal({
  isOpen,
  onClose,
  departmentId,
}: CreateExecutorModalProps) {
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false);
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const createExecutorMutation = useMutation({
    mutationFn: createExecutor,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["executors"],
      });

      handleClose();
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Erro ao cadastrar executor",
      );
    },
  });

  function handleClose() {
    setName("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setPasswordConfirmation("");
    setShowPasswordConfirmation(false);
    setPhone("");
    setCpf("");
    setBirthDate("");
    setErrorMessage("");
    onClose();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = onlyNumbers(phone);
    const normalizedCpf = onlyNumbers(cpf);
    if (birthDate) {
      const dateResult = birthDateSchema.safeParse(birthDate);
      if (!dateResult.success) {
        setErrorMessage(dateResult.error.issues[0].message);
        return;
      }
    }

    if (normalizedName.length < 3) {
      setErrorMessage("O nome deve ter pelo menos 3 caracteres.");
      return;
    }

    if (normalizedName.length > 120) {
      setErrorMessage("O nome deve ter no máximo 120 caracteres.");
      return;
    }

    if (
      normalizedEmail.length > 180 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      setErrorMessage("Informe um e-mail válido.");
      return;
    }

    if (Array.from(password).length < 15) {
      setErrorMessage("A senha deve ter no mínimo 15 caracteres.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setErrorMessage("A senha deve ter no máximo 72 bytes em UTF-8.");
      return;
    }

    if (!passwordConfirmation) {
      setErrorMessage("Confirme a senha inicial.");
      return;
    }

    if (password !== passwordConfirmation) {
      setErrorMessage("As senhas não coincidem.");
      return;
    }

    if (
      normalizedPhone &&
      ![10, 11].includes(normalizedPhone.length)
    ) {
      setErrorMessage("Informe um telefone com 10 ou 11 dígitos.");
      return;
    }

    if (!isValidCpf(normalizedCpf)) {
      setErrorMessage("Informe um CPF válido.");
      return;
    }

    const data: CreateExecutorData = {
      ...(departmentId && { departmentId }),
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
    };

    createExecutorMutation.mutate(data);
  }

  if (!isOpen) {
    return null;
  }

  const loading = createExecutorMutation.isPending;

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-executor-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              id="create-executor-modal-title"
              className="text-2xl font-bold text-slate-800"
            >
              Cadastrar executor
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Crie uma conta para um integrante da equipe de campo
              da sua Secretaria.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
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
              htmlFor="executor-name"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Nome completo
            </label>

            <input
              id="executor-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={loading}
              maxLength={120}
              autoFocus
              autoComplete="name"
              placeholder="Nome do executor"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="executor-email"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              E-mail
            </label>

            <input
              id="executor-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
              maxLength={180}
              autoComplete="email"
              placeholder="executor@prefeitura.gov.br"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="executor-password"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Senha inicial
            </label>

            <div className="relative">
              <input
                id="executor-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={loading}
                autoComplete="new-password"
                placeholder="Mínimo de 15 caracteres"
                className="w-full rounded-2xl border border-slate-200 py-3 pr-28 pl-4 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
              />
              <PasswordVisibilityButton
                inputId="executor-password"
                fieldLabel="senha inicial"
                visible={showPassword}
                onToggle={() => setShowPassword((current) => !current)}
              />
            </div>

            <p className="mt-1 text-xs text-slate-400">
              Use pelo menos 15 caracteres e evite senhas comuns.
            </p>
          </div>

          <div>
            <label
              htmlFor="executor-password-confirmation"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Confirmar senha
            </label>

            <div className="relative">
              <input
                id="executor-password-confirmation"
                type={showPasswordConfirmation ? "text" : "password"}
                value={passwordConfirmation}
                onChange={(event) =>
                  setPasswordConfirmation(event.target.value)
                }
                disabled={loading}
                autoComplete="new-password"
                placeholder="Digite a senha novamente"
                className="w-full rounded-2xl border border-slate-200 py-3 pr-28 pl-4 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
              />
              <PasswordVisibilityButton
                inputId="executor-password-confirmation"
                fieldLabel="confirmação da senha"
                visible={showPasswordConfirmation}
                onToggle={() => setShowPasswordConfirmation((current) => !current)}
              />
            </div>

            {passwordConfirmation && password !== passwordConfirmation && (
              <p className="mt-1 text-xs font-medium text-red-600">
                As senhas não coincidem.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="executor-phone"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Telefone
              <span className="ml-1 font-normal text-slate-400">
                (opcional)
              </span>
            </label>

            <input
              id="executor-phone"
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
              htmlFor="executor-cpf"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              CPF
            </label>

            <input
              id="executor-cpf"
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
              htmlFor="executor-birth-date"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Data de nascimento
              <span className="ml-1 font-normal text-slate-400">
                (opcional)
              </span>
            </label>

            <input
              id="executor-birth-date"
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

          <div className="md:col-span-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            A senha inicial não será exibida novamente. Entregue as
            credenciais diretamente ao executor por um canal seguro.
          </div>

          {errorMessage && (
            <div className="md:col-span-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {errorMessage}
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
                  label="Cadastrando executor"
                />
              ) : (
                "Cadastrar executor"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
