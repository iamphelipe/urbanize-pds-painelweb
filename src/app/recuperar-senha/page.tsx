"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import {
  requestPasswordRecovery,
  resetPasswordWithRecovery,
  verifyPasswordRecoveryCode,
} from "@/services/passwordRecoveryService";
import {
  passwordRecoveryRequestFormSchema,
  passwordRecoveryResetFormSchema,
  passwordRecoveryVerifyFormSchema,
  type PasswordRecoveryRequestFormData,
  type PasswordRecoveryResetFormData,
  type PasswordRecoveryVerifyFormData,
} from "@/validators/passwordRecoveryValidator";

function MailIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M4 6h16v12H4z" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M7 11V8a5 5 0 0 1 10 0v3" />
      <path d="M6 11h12v9H6z" />
    </svg>
  );
}

type RecoveryStep = "request" | "verify" | "reset";

export default function PasswordRecoveryPage() {
  const router = useRouter();
  const [step, setStep] = useState<RecoveryStep>("request");
  const [email, setEmail] = useState("");
  const [feedback, setFeedback] = useState("");
  const [resetToken, setResetToken] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<PasswordRecoveryRequestFormData>({
    resolver: zodResolver(passwordRecoveryRequestFormSchema),
    defaultValues: {
      email: "",
    },
  });

  const verifyForm = useForm<PasswordRecoveryVerifyFormData>({
    resolver: zodResolver(passwordRecoveryVerifyFormSchema),
    defaultValues: {
      email: "",
      code: "",
    },
  });

  const resetForm = useForm<PasswordRecoveryResetFormData>({
    resolver: zodResolver(passwordRecoveryResetFormSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(data: PasswordRecoveryRequestFormData) {
    try {
      const result = await requestPasswordRecovery({
        email: data.email,
      });

      setEmail(data.email);
      verifyForm.setValue("email", data.email);
      setFeedback(result.message);
      setStep("verify");
    } catch (error) {
      setError("root", {
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível solicitar a recuperação de senha.",
      });
    }
  }

  async function onVerify(data: PasswordRecoveryVerifyFormData) {
    try {
      setFeedback("");
      const result = await verifyPasswordRecoveryCode({
        email: data.email,
        code: data.code,
      });

      setResetToken(result.resetToken);
      setStep("reset");
    } catch (error) {
      verifyForm.setError("root", {
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível validar o código.",
      });
    }
  }

  async function onReset(data: PasswordRecoveryResetFormData) {
    if (!resetToken) {
      resetForm.setError("root", {
        message: "A sessão de recuperação expirou. Solicite um novo código.",
      });
      return;
    }

    try {
      await resetPasswordWithRecovery({
        resetToken,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });

      setResetToken("");
      router.replace("/senha-alterada");
    } catch (error) {
      resetForm.setError("root", {
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível redefinir a senha.",
      });
    }
  }

  return (
    <main className="urbanize-login-page relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-8 text-slate-900 transition-colors duration-300 dark:text-slate-100 sm:px-8 lg:px-12">
      <div className="urbanize-orb urbanize-orb-one" />
      <div className="urbanize-orb urbanize-orb-two" />
      <div className="urbanize-orb urbanize-orb-three" />

      <span className="urbanize-leaf urbanize-leaf-one" />
      <span className="urbanize-leaf urbanize-leaf-two" />
      <span className="urbanize-leaf urbanize-leaf-three" />
      <span className="urbanize-leaf urbanize-leaf-four" />
      <section className="urbanize-login-card relative z-10 w-full max-w-xl overflow-hidden rounded-[2rem] border border-white/80 bg-white/80 px-6 py-8 shadow-2xl shadow-emerald-950/10 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/80 dark:shadow-black/30 sm:px-10 sm:py-10">
        <div className="urbanize-card-shine" />
        <div className="relative mb-8 flex flex-col items-center text-center">
          <div className="mb-5 flex h-36 w-60 items-center justify-center sm:h-40 sm:w-64">
            <Image
              src="/logo-urbanize-3.png"
              alt="Logo Urbanize"
              width={420}
              height={280}
              priority
              className="block h-auto w-full object-contain drop-shadow-[0_22px_28px_rgba(15,23,42,0.12)] dark:hidden"
            />

            <Image
              src="/logo-transparente-dark.png"
              alt="Logo Urbanize"
              width={420}
              height={280}
              priority
              className="hidden h-auto w-full object-contain drop-shadow-[0_22px_36px_rgba(16,185,129,0.18)] dark:block"
            />
          </div>

          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Recuperar senha
          </h1>

          <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-300">
            {step === "request" &&
              "Informe seu e-mail para receber um código de recuperação."}
            {step === "verify" &&
              "Digite o código de 6 dígitos enviado para o e-mail informado."}
            {step === "reset" &&
              "Crie uma nova senha segura para acessar sua conta."}
          </p>
        </div>

        {step === "request" && (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              E-mail
            </label>

            <div className="urbanize-input-wrapper">
              <span className="urbanize-input-icon">
                <MailIcon />
              </span>

              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="seu@email.com"
                {...register("email")}
                className="urbanize-input"
              />
            </div>

            {errors.email && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                {errors.email.message}
              </p>
            )}
          </div>

          {errors.root && (
            <p
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
              aria-live="polite"
            >
              {errors.root.message}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="urbanize-login-button"
          >
            {isSubmitting ? (
              <LoadingSpinner
                size="sm"
                tone="light"
                label="Enviando código"
              />
            ) : (
              "Enviar código"
            )}
          </button>
        </form>
        )}

        {step === "verify" && (
          <form
            onSubmit={verifyForm.handleSubmit(onVerify)}
            className="mt-6 space-y-5"
          >
            <input type="hidden" {...verifyForm.register("email")} />

            {feedback && (
              <p className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-200">
                {feedback}
              </p>
            )}

            <div>
              <label
                htmlFor="recovery-code"
                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Código de recuperação
              </label>

              <div className="urbanize-input-wrapper">
                <input
                  id="recovery-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  {...verifyForm.register("code")}
                  className="urbanize-input text-center text-2xl font-black tracking-[0.35em]"
                />
              </div>

              {verifyForm.formState.errors.code && (
                <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                  {verifyForm.formState.errors.code.message}
                </p>
              )}
            </div>

            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              Código solicitado para <strong>{email}</strong>.
            </p>

            {verifyForm.formState.errors.root && (
              <p
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                aria-live="polite"
              >
                {verifyForm.formState.errors.root.message}
              </p>
            )}

            <button
              type="submit"
              disabled={verifyForm.formState.isSubmitting}
              className="urbanize-login-button"
            >
              {verifyForm.formState.isSubmitting ? (
                <LoadingSpinner
                  size="sm"
                  tone="light"
                  label="Validando código"
                />
              ) : (
                "Validar código"
              )}
            </button>
          </form>
        )}

        {step === "reset" && (
          <form
            onSubmit={resetForm.handleSubmit(onReset)}
            className="mt-6 space-y-5"
          >
            <div>
              <label
                htmlFor="new-password"
                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Nova senha
              </label>

              <div className="urbanize-input-wrapper">
                <span className="urbanize-input-icon">
                  <LockIcon />
                </span>

                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  {...resetForm.register("newPassword")}
                  className="urbanize-input"
                />
              </div>

              {resetForm.formState.errors.newPassword && (
                <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                  {resetForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-600 dark:bg-slate-950/70 dark:text-slate-300">
              Use pelo menos 15 caracteres, incluindo uma letra, um número e um caractere especial.
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Confirmar nova senha
              </label>

              <div className="urbanize-input-wrapper">
                <span className="urbanize-input-icon">
                  <LockIcon />
                </span>

                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  {...resetForm.register("confirmPassword")}
                  className="urbanize-input"
                />
              </div>

              {resetForm.formState.errors.confirmPassword && (
                <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                  {resetForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            {resetForm.formState.errors.root && (
              <p
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                aria-live="polite"
              >
                {resetForm.formState.errors.root.message}
              </p>
            )}

            <button
              type="submit"
              disabled={resetForm.formState.isSubmitting}
              className="urbanize-login-button"
            >
              {resetForm.formState.isSubmitting
                ? "Redefinindo..."
                : "Redefinir senha"}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link
            href="/login"
            className="text-sm font-semibold text-green-700 hover:text-green-800 dark:text-green-400"
          >
            ← Voltar para o login
          </Link>
        </div>
      </section>
    </main>
  );
}
