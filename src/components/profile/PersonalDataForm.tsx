"use client";

import { birthDateMinimum, adultBirthDateMaximum } from "@/validators/birthDateValidator";
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Mail, Phone, Save, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";

import { updateProfile } from "@/services/profileService";
import { useAuthStore } from "@/store/authStore";
import type { Profile, ProfileResponse } from "@/types/profile";
import {
  profileFormSchema,
  type ProfileFormValues,
} from "@/validators/profileValidator";

function formatPhoneInput(phone: string | null) {
  if (!phone) return "";

  const digits = phone.replace(/\D/g, "");

  if (digits.length === 11) {
    return digits.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
  }

  if (digits.length === 10) {
    return digits.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
  }

  return phone;
}

const inputClassName =
  "w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:focus:ring-green-950";

export function PersonalDataForm({ profile }: { profile: Profile }) {
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const setAuth = useAuthStore((state) => state.setAuth);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: profile.name,
      phone: formatPhoneInput(profile.phone),
      birthDate: profile.birthDate?.slice(0, 10) ?? "",
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (result) => {
      queryClient.setQueryData<ProfileResponse>(["profile"], {
        user: result.user,
      });

      setAuth({
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        municipalityId: result.user.municipalityId,
        departmentId: result.user.departmentId,
        department: result.user.department,
      });

      reset({
        name: result.user.name,
        phone: formatPhoneInput(result.user.phone),
        birthDate: result.user.birthDate?.slice(0, 10) ?? "",
      });

      setSuccessMessage(result.message);
    },
  });

  function onSubmit(values: ProfileFormValues) {
    setSuccessMessage(null);
    updateMutation.reset();

    updateMutation.mutate({
      name: values.name.trim(),
      phone: values.phone.trim() || null,
      birthDate: values.birthDate || null,
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-8">
      <div>
        <p className="text-sm font-semibold text-green-700 dark:text-green-400">
          Informações pessoais
        </p>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          Seus dados
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Mantenha seus dados de contato sempre atualizados.
        </p>
      </div>

      <form noValidate className="mt-6 space-y-5" onSubmit={handleSubmit(onSubmit)}>
        <div>
          <label
            htmlFor="profile-name"
            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            Nome completo
          </label>
          <div className="relative">
            <UserRound
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="profile-name"
              autoComplete="name"
              className={inputClassName}
              {...register("name")}
            />
          </div>
          {errors.name && (
            <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.name.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="profile-email"
            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            E-mail
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="profile-email"
              type="email"
              autoComplete="email"
              className={inputClassName}
              value={profile.email}
              readOnly
              aria-readonly="true"
            />
          </div>
          {profile.role === "ADMIN" ? (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              O e-mail administrativo é fixo nesta tela.
            </p>
          ) : (
            <a href="#profile-email-change" className="mt-1.5 inline-block text-xs font-semibold text-green-700 underline dark:text-green-400">
              Alterar e-mail com códigos de confirmação
            </a>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-phone"
              className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Telefone
            </label>
            <div className="relative">
              <Phone
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                placeholder="(00) 00000-0000"
                className={inputClassName}
                {...register("phone")}
              />
            </div>
            {errors.phone && (
              <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="profile-birth-date"
              className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Data de nascimento
            </label>
            <div className="relative">
              <CalendarDays
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="profile-birth-date"
                type="date"
                min={birthDateMinimum()}
                max={adultBirthDateMaximum()}
                aria-describedby="profile-birth-date-help"
                className={inputClassName}
                {...register("birthDate")}
              />
            </div>
            <p id="profile-birth-date-help" className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              A idade deve estar entre 18 e 120 anos.
            </p>
            {errors.birthDate && (
              <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.birthDate.message}
              </p>
            )}
          </div>
        </div>

        <div aria-live="polite">
          {successMessage && (
            <p className="rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-700 dark:bg-green-950/50 dark:text-green-300">
              {successMessage}
            </p>
          )}

          {updateMutation.isError && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
              {updateMutation.error instanceof Error
                ? updateMutation.error.message
                : "Não foi possível atualizar o perfil"}
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!isDirty || updateMutation.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-green-700/20 transition hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-100 disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-green-950"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {updateMutation.isPending ? (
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
    </section>
  );
}
