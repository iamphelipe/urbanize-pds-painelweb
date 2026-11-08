"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { isPanelUserRole } from "@/lib/authRoles";
import { getDemandEmailReturnPath } from "@/lib/demandEmailLink";

import { loginSchema, LoginFormData } from "@/validators/authValidator";
import { login } from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import { ThemeToggle } from "@/components/ThemeToggle";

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

function EyeIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="m3 3 18 18" />
      <path d="M10.6 10.6A2 2 0 0 0 12 14a2 2 0 0 0 1.4-.6" />
      <path d="M9.9 5.3A10.3 10.3 0 0 1 12 5c6.5 0 10 7 10 7a18.5 18.5 0 0 1-3 4.2" />
      <path d="M6.5 6.8C3.6 8.8 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 4.1-.9" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2.4"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [errorMessage, setErrorMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  async function handleLogin(data: LoginFormData) {
    try {
      setErrorMessage("");

      const response = await login(data);

      if (!isPanelUserRole(response.user.role)) {
        setErrorMessage(
          "Você não tem permissão para acessar o painel Urbanize.",
        );
        return;
      }

      setAuth(response.user);

      const returnPath = getDemandEmailReturnPath(
        new URLSearchParams(window.location.search).get("returnTo"),
        response.user.role,
      );
      if (returnPath) {
        router.push(returnPath);
        return;
      }

      if (response.user.role === "EXECUTOR") {
        router.push("/dashboard/assigned-requests");
        return;
      }

      if (response.user.role === "DEPARTMENT_MANAGER") {
        router.push("/dashboard/requests");
        return;
      }

      router.push("/dashboard");
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
        return;
      }

      setErrorMessage("Erro ao fazer login.");
    }
  }

  return (
    <main className="urbanize-login-page relative min-h-screen overflow-hidden px-5 py-8 text-slate-900 transition-colors duration-300 dark:text-slate-100 sm:px-8 lg:px-12">
        <div className="urbanize-orb urbanize-orb-one" />
        <div className="urbanize-orb urbanize-orb-two" />
        <div className="urbanize-orb urbanize-orb-three" />

        <span className="urbanize-leaf urbanize-leaf-one" />
        <span className="urbanize-leaf urbanize-leaf-two" />
        <span className="urbanize-leaf urbanize-leaf-three" />
        <span className="urbanize-leaf urbanize-leaf-four" />

        <section className="relative z-10 mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-7xl items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="hidden animate-[urbanizeRevealUp_0.8s_ease-out] lg:block">
            <div className="max-w-xl">
              <div className="mb-7 flex flex-wrap items-center gap-5">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/60 px-4 py-2 text-sm font-bold text-emerald-700 shadow-sm shadow-emerald-900/5 backdrop-blur transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 active:scale-95 dark:border-emerald-400/20 dark:bg-slate-900/70 dark:text-emerald-200 dark:hover:border-emerald-300/40 dark:hover:bg-slate-800 dark:hover:text-emerald-100"
                >
                  <span aria-hidden="true">←</span>
                  Voltar para o início
                </Link>

                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/60 px-4 py-2 text-sm font-semibold text-emerald-700 shadow-sm shadow-emerald-900/5 backdrop-blur dark:border-emerald-400/20 dark:bg-slate-900/70 dark:text-emerald-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_18px_rgba(34,197,94,0.9)]" />
                  Gestão urbana inteligente
                </span>

                <ThemeToggle compact />
              </div>

              <h1 className="text-5xl font-black leading-tight tracking-tight text-slate-900 xl:text-6xl">
                Cidades melhores começam com{" "}
                <span className="text-emerald-600">gestão.</span>
              </h1>

              <div className="mt-6 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-500 to-lime-400" />

              <p className="mt-7 max-w-lg text-lg leading-8 text-slate-600">
                O Urbanize conecta pessoas, tecnologia e sustentabilidade para
                transformar os espaços urbanos com mais eficiência.
              </p>
            </div>

            <div className="urbanize-city-card mt-12">
              <div className="urbanize-city-skyline" aria-hidden="true">
                <span className="building building-one" />
                <span className="building building-two" />
                <span className="building building-three" />
                <span className="building building-four" />
                <span className="building building-five" />
              </div>

              <div className="urbanize-wave urbanize-wave-one" />
              <div className="urbanize-wave urbanize-wave-two" />

              <div className="urbanize-hero-icon urbanize-hero-icon-one">
                ♻
              </div>
              <div className="urbanize-hero-icon urbanize-hero-icon-two">
                👥
              </div>
              <div className="urbanize-hero-icon urbanize-hero-icon-three">
                🌿
              </div>

              <div className="urbanize-glow-dots" />
            </div>
          </div>

          <section className="mx-auto w-full max-w-xl animate-[urbanizeRevealUp_0.9s_ease-out]">
            <div className="urbanize-login-card relative overflow-hidden rounded-[2rem] border border-white/80 bg-white/80 px-6 py-8 shadow-2xl shadow-emerald-950/10 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/80 dark:shadow-black/30 sm:px-10 sm:py-10">
              <div className="urbanize-card-shine" />

              <div className="relative mb-8 flex flex-col items-center text-center">
                <div className="mb-5 flex h-40 w-64 items-center justify-center sm:h-44 sm:w-72">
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

                <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                  Acesse o painel
                </h2>

                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-300">
                  Gerencie solicitações urbanas com segurança, eficiência e uma
                  experiência moderna.
                </p>
              </div>

              <form
                onSubmit={handleSubmit(handleLogin)}
                className="relative space-y-5"
              >
                <div>
                  <label htmlFor="login-email" className="mb-2 block text-sm font-bold text-slate-700 dark:text-slate-200">
                    E-mail
                  </label>

                  <div className="urbanize-input-wrapper">
                    <span className="urbanize-input-icon">
                      <MailIcon />
                    </span>

                    <input
                      {...register("email")}
                      id="login-email"
                      type="email"
                      autoComplete="username"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? "login-email-error" : undefined}
                      placeholder="admin@urbanize.com"
                      className="urbanize-input"
                    />
                  </div>

                  {errors.email && (
                    <p id="login-email-error" className="mt-2 text-sm font-medium text-red-500">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="login-password" className="mb-2 block text-sm font-bold text-slate-700 dark:text-slate-200">
                    Senha
                  </label>

                  <div className="urbanize-input-wrapper">
                    <span className="urbanize-input-icon">
                      <LockIcon />
                    </span>

                    <input
                      {...register("password")}
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? "login-password-error" : undefined}
                      placeholder="Digite sua senha"
                      className="urbanize-input pr-12"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-emerald-700"
                      aria-label={
                        showPassword ? "Ocultar senha" : "Mostrar senha"
                      }
                    >
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>

                  {errors.password && (
                    <p id="login-password-error" className="mt-2 text-sm font-medium text-red-500">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                <div className="flex justify-end">
                  <Link
                    href="/recuperar-senha"
                    className="text-sm font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
                  >
                    Esqueci minha senha
                  </Link>
                </div>

                {errorMessage && (
                  <p className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600 shadow-sm">
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="urbanize-login-button group"
                >
                  <span>{isSubmitting ? "Entrando..." : "Entrar"}</span>
                  {!isSubmitting && (
                    <span className="transition duration-300 group-hover:translate-x-1">
                      <ArrowIcon />
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-4 pt-2 text-xs font-semibold text-slate-400">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-200 to-slate-200" />
                  <span>URBANIZE</span>
                  <div className="h-px flex-1 bg-gradient-to-l from-transparent via-slate-200 to-slate-200" />
                </div>

                <p className="text-center text-sm font-semibold text-emerald-700">
                  Sistema de Gestão Urbana
                </p>
              </form>
            </div>
          </section>
        </section>

        <footer className="relative z-10 mt-6 text-center text-xs font-medium text-slate-400">
          © 2026 Urbanize. Todos os direitos reservados.
        </footer>
    </main>
  );
}
