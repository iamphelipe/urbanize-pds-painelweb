"use client";

import { useQuery } from "@tanstack/react-query";
import { RefreshCw, UserRound } from "lucide-react";

import { PasswordForm } from "@/components/profile/PasswordForm";
import { EmailChangeForm } from "@/components/profile/EmailChangeForm";
import { PersonalDataForm } from "@/components/profile/PersonalDataForm";
import { ProfileSummary } from "@/components/profile/ProfileSummary";
import { getProfile } from "@/services/profileService";

export default function ProfilePage() {
  const {
    data,
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["profile"],
    queryFn: getProfile,
  });

  return (
    <div className="animate-[fadeIn_0.4s_ease-out] space-y-6">
      <div className="overflow-hidden rounded-3xl border border-green-600/20 bg-gradient-to-r from-green-700 to-emerald-600 p-6 text-white shadow-xl shadow-green-900/10 md:p-8">
        <div className="flex items-start gap-4">
          <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 sm:flex">
            <UserRound className="h-6 w-6" aria-hidden="true" />
          </div>

          <div>
            <p className="text-sm font-medium text-green-100">
              Minha conta
            </p>
            <h1 className="mt-2 text-3xl font-bold md:text-5xl">
              Perfil
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-green-50 md:text-base">
              Consulte seus dados, atualize suas informações pessoais e
              gerencie a segurança da sua conta.
            </p>
          </div>
        </div>
      </div>

      {isLoading && (
        <div
          className="grid animate-pulse gap-6 lg:grid-cols-[320px_minmax(0,1fr)]"
          aria-label="Carregando perfil"
        >
          <div className="h-[540px] rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="space-y-6">
            <div className="h-[500px] rounded-2xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-[540px] rounded-2xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      )}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm dark:border-red-900/60 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Não foi possível carregar seu perfil
          </h2>
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            {error instanceof Error
              ? error.message
              : "Tente novamente em alguns instantes."}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-100 disabled:opacity-50 dark:focus:ring-green-950"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Tentar novamente
          </button>
        </div>
      )}

      {data?.user && (
        <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <ProfileSummary profile={data.user} />

          <div className="space-y-6">
            <PersonalDataForm
              key={data.user.updatedAt}
              profile={data.user}
            />
            {data.user.role !== "ADMIN" && <EmailChangeForm currentEmail={data.user.email} />}
            <PasswordForm />
          </div>
        </div>
      )}
    </div>
  );
}
