"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import {
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { changePassword } from "@/services/profileService";
import { useAuthStore } from "@/store/authStore";
import {
  changePasswordFormSchema,
  type ChangePasswordFormValues,
} from "@/validators/profileValidator";

import { useForm, useWatch, type UseFormRegisterReturn } from "react-hook-form";

interface PasswordFieldProps {
  id: string;
  label: string;
  autoComplete: string;
  registration: UseFormRegisterReturn;
  error?: string;
}

function PasswordField({
  id,
  label,
  autoComplete,
  registration,
  error,
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
      >
        {label}
      </label>

      <div className="relative">
        <LockKeyhole
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />

        <input
          id={id}
          type={isVisible ? "text" : "password"}
          autoComplete={autoComplete}
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:focus:ring-green-950"
          {...registration}
        />

        <button
          type="button"
          onClick={() => setIsVisible((current) => !current)}
          aria-label={isVisible ? "Ocultar senha" : "Mostrar senha"}
          title={isVisible ? "Ocultar senha" : "Mostrar senha"}
          className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-green-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          {isVisible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {error && (
        <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function PasswordForm() {
  const router = useRouter();
  const logout = useAuthStore((state) => state.logout);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  const newPassword =
    useWatch({
      control,
      name: "newPassword",
    }) ?? "";

  const requirements = [
    {
      label: "15 caracteres",
      met: Array.from(newPassword).length >= 15,
    },
    {
      label: "Uma letra",
      met: /[A-Za-z]/.test(newPassword),
    },
    {
      label: "Um número",
      met: /[0-9]/.test(newPassword),
    },
    {
      label: "Um caractere especial",
      met: /[^A-Za-z0-9]/.test(newPassword),
    },
  ];

  const passwordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: async () => {
      reset();
      await logout();
      router.replace("/senha-alterada", { scroll: true });
    },
  });

  function onSubmit(values: ChangePasswordFormValues) {
    passwordMutation.reset();
    passwordMutation.mutate(values);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-8">
      <div>
        <p className="text-sm font-semibold text-green-700 dark:text-green-400">
          Segurança
        </p>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          Alterar senha
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Confirme sua senha atual e defina uma nova senha segura.
        </p>
      </div>

      <form className="mt-6 space-y-5" onSubmit={handleSubmit(onSubmit)}>
        <PasswordField
          id="current-password"
          label="Senha atual"
          autoComplete="current-password"
          registration={register("currentPassword")}
          error={errors.currentPassword?.message}
        />

        <PasswordField
          id="new-password"
          label="Nova senha"
          autoComplete="new-password"
          registration={register("newPassword")}
          error={errors.newPassword?.message}
        />

        <div className="grid gap-2 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 dark:bg-slate-950/70">
          {requirements.map((requirement) => {
            const Icon = requirement.met ? CheckCircle2 : Circle;

            return (
              <div
                key={requirement.label}
                className={`flex items-center gap-2 text-xs font-medium ${
                  requirement.met
                    ? "text-green-700 dark:text-green-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {requirement.label}
              </div>
            );
          })}
        </div>

        <PasswordField
          id="confirm-new-password"
          label="Confirmar nova senha"
          autoComplete="new-password"
          registration={register("confirmNewPassword")}
          error={errors.confirmNewPassword?.message}
        />

        <div aria-live="polite">
          {passwordMutation.isError && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
              {passwordMutation.error instanceof Error
                ? passwordMutation.error.message
                : "Não foi possível alterar a senha"}
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={passwordMutation.isPending || passwordMutation.isSuccess}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-green-700 dark:hover:bg-green-600 dark:focus:ring-green-950"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            {passwordMutation.isPending ? (
              <LoadingSpinner
                size="sm"
                tone="light"
                label="Alterando senha"
              />
            ) : (
              "Alterar senha"
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
