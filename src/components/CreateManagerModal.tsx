"use client";

import { birthDateMinimum, birthDateSchema, birthDateToday } from "@/validators/birthDateValidator";
import { isValidCpf } from "@/lib/cpf";
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { listMunicipalities } from "@/services/municipalityService";
import { formatCpf, formatPhone, onlyNumbers } from "@/utils/format";

import type { CreateManagerData, Municipality } from "@/types/municipality";

interface CreateManagerModalProps {
  open: boolean;
  loading?: boolean;
  municipality?: Pick<Municipality, "id" | "name" | "state">;
  onClose: () => void;
  onSubmit: (data: CreateManagerData) => Promise<void>;
}

export function CreateManagerModal({
  open,
  ...contentProps
}: CreateManagerModalProps) {
  if (!open) return null;

  return <CreateManagerModalContent {...contentProps} />;
}

function CreateManagerModalContent({
  loading = false,
  municipality,
  onClose,
  onSubmit,
}: Omit<CreateManagerModalProps, "open">) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [pickedMunicipalityId, setMunicipalityId] = useState("");
  const municipalityId = municipality?.id ?? pickedMunicipalityId;
  const [municipalitySearch, setMunicipalitySearch] = useState("");
  const [debouncedMunicipalitySearch, setDebouncedMunicipalitySearch] =
    useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedMunicipalitySearch(municipalitySearch.trim());
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [municipalitySearch]);

  const {
    data: municipalitiesResponse,
    isFetching: municipalitiesLoading,
    isError: municipalitiesError,
  } = useQuery({
    queryKey: [
      "municipalities",
      "manager-registration",
      debouncedMunicipalitySearch,
    ],
    queryFn: () =>
      listMunicipalities({
        page: 1,
        limit: 20,
        search: debouncedMunicipalitySearch || undefined,
        status: "ACTIVE",
      }),
    staleTime: 30_000,
    enabled: !municipality,
  });

  const municipalities = municipalitiesResponse?.municipalities ?? [];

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

      if (normalizedName.length < 3) {
        setError("O nome deve ter pelo menos 3 caracteres.");
        return;
      }

      if (normalizedName.length > 120) {
        setError("O nome deve ter no máximo 120 caracteres.");
        return;
      }

      if (
        normalizedEmail.length > 180 ||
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

      if (
        normalizedPhone &&
        ![10, 11].includes(normalizedPhone.length)
      ) {
        setError("Informe um telefone com 10 ou 11 dígitos.");
        return;
      }

      if (!isValidCpf(normalizedCpf)) {
        setError("Informe um CPF válido.");
        return;
      }

      if (!municipalityId) {
        setError("Selecione uma prefeitura.");
        return;
      }

      await onSubmit({
        name: normalizedName,
        email: normalizedEmail,
        password,
        cpf: normalizedCpf,
        municipalityId,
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
          : "Erro ao cadastrar gestor",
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
        aria-labelledby="create-manager-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              id="create-manager-modal-title"
              className="text-2xl font-bold text-slate-800"
            >
              Cadastrar gestor
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Cadastre um gestor vinculado a uma prefeitura ativa.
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
          className="grid gap-4 sm:grid-cols-2"
        >
          <div>
            <label
              htmlFor="manager-name"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Nome
            </label>

            <input
              id="manager-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={loading}
              maxLength={120}
              autoFocus
              autoComplete="name"
              placeholder="Nome completo"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="manager-email"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              E-mail
            </label>

            <input
              id="manager-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
              maxLength={180}
              autoComplete="email"
              placeholder="gestor@prefeitura.gov.br"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="manager-password"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Senha inicial
            </label>

            <input
              id="manager-password"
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
              htmlFor="manager-password-confirmation"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Confirmar senha
            </label>

            <input
              id="manager-password-confirmation"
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
              htmlFor="manager-phone"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Telefone
              <span className="ml-1 font-normal text-slate-400">
                (opcional)
              </span>
            </label>

            <input
              id="manager-phone"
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
              htmlFor="manager-cpf"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              CPF
            </label>

            <input
              id="manager-cpf"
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
              htmlFor="manager-birth-date"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Data de nascimento
              <span className="ml-1 font-normal text-slate-400">
                (opcional)
              </span>
            </label>

            <input
              id="manager-birth-date"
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

          {municipality ? (
            <div className="sm:col-span-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-sm font-semibold text-slate-700">Prefeitura</p>
              <p className="mt-1 text-sm text-slate-700">{municipality.name} – {municipality.state}</p>
            </div>
          ) : (
            <>
              <div className="sm:col-span-2">
                <label
                  htmlFor="manager-municipality-search"
                  className="mb-1 block text-sm font-semibold text-slate-700"
                >
                  Buscar prefeitura
                </label>

                <input
                  id="manager-municipality-search"
                  type="search"
                  value={municipalitySearch}
                  onChange={(event) => {
                    setMunicipalitySearch(event.target.value);
                    setMunicipalityId("");
                  }}
                  disabled={loading}
                  autoComplete="off"
                  placeholder="Digite o município ou a UF"
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
                />

                <p className="mt-1 text-xs text-slate-400">
                  A busca considera somente prefeituras ativas.
                </p>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="manager-municipality"
                  className="mb-1 block text-sm font-semibold text-slate-700"
                >
                  Prefeitura
                </label>

                <select
                  id="manager-municipality"
                  value={municipalityId}
                  onChange={(event) =>
                    setMunicipalityId(event.target.value)
                  }
                  disabled={
                    loading ||
                    municipalitiesLoading ||
                    municipalitiesError ||
                    municipalities.length === 0
                  }
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value="">
                    {municipalitiesLoading
                      ? "Buscando prefeituras..."
                      : municipalitiesError
                        ? "Não foi possível carregar as prefeituras"
                        : municipalities.length === 0
                          ? "Nenhuma prefeitura ativa encontrada"
                          : "Selecione a prefeitura"}
                  </option>

                  {municipalities.map((municipality) => (
                    <option
                      key={municipality.id}
                      value={municipality.id}
                    >
                      {municipality.name} - {municipality.state}
                    </option>
                  ))}
                </select>

                {municipalitiesError && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    Não foi possível pesquisar as prefeituras. Tente novamente.
                  </p>
                )}

                {!municipalitiesLoading &&
                  !municipalitiesError &&
                  municipalitiesResponse &&
                  municipalitiesResponse.pagination.total > municipalities.length && (
                    <p className="mt-1 text-xs text-slate-400">
                      Mostrando até 20 resultados. Digite o nome ou a UF para
                      refinar a busca.
                    </p>
                  )}
              </div>
            </>
          )}

          <div className="sm:col-span-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            A senha inicial não será exibida novamente. Entregue as
            credenciais diretamente ao gestor por um canal seguro.
          </div>

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 sm:col-span-2">
              {error}
            </div>
          )}

          <div className="mt-2 flex justify-end gap-3 sm:col-span-2">

            <button
              type="submit"
              disabled={loading}
              className="rounded-2xl bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <LoadingSpinner
                  size="sm"
                  tone="light"
                  label="Criando gestor"
                />
              ) : (
                "Cadastrar gestor"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
