"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { ThemeToggle } from "@/components/ThemeToggle";
import {
  AccountReactivationError,
  reactivateCitizenAccount,
} from "@/services/accountReactivationService";

const reactivationTokenPattern = /^[a-f0-9]{64}$/;

type ViewState =
  | "loading"
  | "ready"
  | "submitting"
  | "success"
  | "invalid"
  | "error";

function ShieldIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-9 w-9"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M12 3 5 6v5c0 4.8 2.8 8.4 7 10 4.2-1.6 7-5.2 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function SuccessIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-10 w-10"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 2.7 2.7L16.5 9" />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-10 w-10"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M12 4 3 20h18L12 4Z" />
      <path d="M12 9v5" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
    />
  );
}

function getTokenFromLocation() {
  const url = new URL(window.location.href);
  const queryToken = url.searchParams.get("token");
  const fragment = url.hash.startsWith("#")
    ? url.hash.slice(1)
    : url.hash;
  const fragmentToken =
    new URLSearchParams(fragment).get("token");

  return (
    queryToken?.trim() ||
    fragmentToken?.trim() ||
    ""
  );
}

function clearSensitiveUrl() {
  window.history.replaceState(
    null,
    "",
    window.location.pathname,
  );
}

export default function AccountReactivationPage() {
  const tokenRef = useRef<string | null>(null);
  const [viewState, setViewState] =
    useState<ViewState>("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const capturedToken =
      tokenRef.current ??
      getTokenFromLocation();

    if (!tokenRef.current) {
      clearSensitiveUrl();
    }

    const isValidToken =
      reactivationTokenPattern.test(
        capturedToken,
      );

    if (isValidToken) {
      tokenRef.current = capturedToken;
    }

    const animationFrame =
      window.requestAnimationFrame(() => {
        if (!isValidToken) {
          setMessage(
            "Este link de reativação é inválido, já foi utilizado ou está incompleto.",
          );
          setViewState("invalid");
          return;
        }

        setViewState("ready");
      });

    return () => {
      window.cancelAnimationFrame(animationFrame);
    };
  }, []);

  async function handleReactivation() {
    const token = tokenRef.current;

    if (!token) {
      setViewState("invalid");
      setMessage(
        "O link de reativação não está mais disponível.",
      );
      return;
    }

    setViewState("submitting");
    setMessage("");

    try {
      const result =
        await reactivateCitizenAccount(token);

      tokenRef.current = null;
      setMessage(result.message);
      setViewState("success");
    } catch (error) {
      if (
        error instanceof AccountReactivationError &&
        error.status === 400
      ) {
        tokenRef.current = null;
        setMessage(error.message);
        setViewState("invalid");
        return;
      }

      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível reativar a conta.",
      );
      setViewState("error");
    }
  }

  const isReady = viewState === "ready";
  const isSubmitting = viewState === "submitting";
  const canSubmit =
    isReady || viewState === "error";

  return (
    <main className="urbanize-login-page relative min-h-screen overflow-hidden px-5 py-8 text-slate-900 transition-colors duration-300 dark:text-slate-100 sm:px-8">
      <div className="urbanize-orb urbanize-orb-one" />
      <div className="urbanize-orb urbanize-orb-two" />
      <div className="urbanize-orb urbanize-orb-three" />

      <span className="urbanize-leaf urbanize-leaf-one" />
      <span className="urbanize-leaf urbanize-leaf-two" />
      <span className="urbanize-leaf urbanize-leaf-three" />

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-3xl flex-col">
        <header className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/70 px-4 py-2 text-sm font-bold text-emerald-700 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:bg-emerald-50 dark:border-emerald-400/20 dark:bg-slate-900/70 dark:text-emerald-200 dark:hover:bg-slate-800"
          >
            <span aria-hidden="true">←</span>
            Início
          </Link>

          <ThemeToggle compact />
        </header>

        <section className="my-auto py-10">
          <div className="urbanize-login-card relative overflow-hidden rounded-[2rem] border border-white/80 bg-white/85 px-6 py-8 shadow-2xl shadow-emerald-950/10 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/85 dark:shadow-black/30 sm:px-12 sm:py-11">
            <div className="urbanize-card-shine" />

            <div className="relative flex flex-col items-center text-center">
              <div className="mb-2 flex h-24 w-48 items-center justify-center sm:h-28 sm:w-56">
                <Image
                  src="/logo-urbanize-3.png"
                  alt="Urbanize"
                  width={360}
                  height={220}
                  priority
                  className="block h-auto w-full object-contain dark:hidden"
                />
                <Image
                  src="/logo-transparente-dark.png"
                  alt="Urbanize"
                  width={360}
                  height={220}
                  priority
                  className="hidden h-auto w-full object-contain dark:block"
                />
              </div>

              {viewState === "loading" && (
                <>
                  <div className="mt-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/20">
                    <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/35 border-t-white" />
                  </div>
                  <h1 className="mt-6 text-3xl font-black tracking-tight">
                    Verificando seu link
                  </h1>
                  <p className="mt-3 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-300">
                    Aguarde enquanto preparamos a confirmação segura.
                  </p>
                </>
              )}

              {(isReady ||
                isSubmitting ||
                viewState === "error") && (
                <>
                  <div className="mt-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 shadow-lg shadow-emerald-900/5 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <ShieldIcon />
                  </div>

                  <span className="mt-6 rounded-full bg-emerald-100 px-3 py-1 text-xs font-black uppercase tracking-[0.16em] text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Confirmação segura
                  </span>

                  <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">
                    Reativar sua conta?
                  </h1>

                  <p className="mt-4 max-w-lg text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
                    Ao confirmar, a exclusão definitiva será cancelada e sua
                    conta Urbanize voltará a ficar disponível.
                  </p>

                  <div className="mt-7 w-full rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-left text-sm leading-6 text-amber-800 dark:border-amber-500/20 dark:bg-amber-950/30 dark:text-amber-200">
                    <strong className="block font-black">
                      Importante
                    </strong>
                    A reativação não inicia uma sessão automaticamente. Depois
                    da confirmação, entre novamente pelo aplicativo do cidadão.
                  </div>

                  {viewState === "error" && (
                    <p
                      role="alert"
                      className="mt-5 w-full rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-left text-sm font-medium leading-6 text-red-700 dark:border-red-500/20 dark:bg-red-950/30 dark:text-red-200"
                    >
                      {message}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleReactivation}
                    disabled={isSubmitting || !canSubmit}
                    className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-black text-white shadow-lg shadow-emerald-600/20 transition hover:-translate-y-0.5 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0"
                  >
                    {isSubmitting ? (
                      <>
                        <Spinner />
                        Reativando conta...
                      </>
                    ) : viewState === "error" ? (
                      "Tentar novamente"
                    ) : (
                      "Confirmar reativação"
                    )}
                  </button>

                  <Link
                    href="/"
                    className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-slate-200 bg-white/70 px-6 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-950/30 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    Agora não
                  </Link>
                </>
              )}

              {viewState === "success" && (
                <>
                  <div className="mt-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
                    <SuccessIcon />
                  </div>
                  <h1 className="mt-6 text-3xl font-black tracking-tight sm:text-4xl">
                    Conta reativada
                  </h1>
                  <p
                    role="status"
                    className="mt-4 max-w-lg text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base"
                  >
                    {message}
                  </p>
                  <div className="mt-7 w-full rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm leading-6 text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-950/30 dark:text-emerald-200">
                    Acesse novamente o aplicativo Urbanize usando seu e-mail e
                    sua senha.
                  </div>
                  <Link
                    href="/"
                    className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-black text-white shadow-lg shadow-emerald-600/20 transition hover:-translate-y-0.5 hover:bg-emerald-700"
                  >
                    Ir para o início
                  </Link>
                </>
              )}

              {viewState === "invalid" && (
                <>
                  <div className="mt-5 flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-red-700 shadow-lg shadow-red-900/5 dark:bg-red-950/40 dark:text-red-300">
                    <WarningIcon />
                  </div>
                  <h1 className="mt-6 text-3xl font-black tracking-tight sm:text-4xl">
                    Link indisponível
                  </h1>
                  <p
                    role="alert"
                    className="mt-4 max-w-lg text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base"
                  >
                    {message}
                  </p>
                  <div className="mt-7 w-full rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm leading-6 text-slate-600 dark:border-slate-700 dark:bg-slate-950/30 dark:text-slate-300">
                    O prazo de recuperação pode ter terminado ou este link já
                    pode ter sido utilizado. Se a conta ainda existir, tente
                    entrar novamente pelo aplicativo.
                  </div>
                  <Link
                    href="/"
                    className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-black text-white shadow-lg shadow-emerald-600/20 transition hover:-translate-y-0.5 hover:bg-emerald-700"
                  >
                    Voltar ao início
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>

        <footer className="text-center text-xs font-medium text-slate-400">
          © 2026 Urbanize. Todos os direitos reservados.
        </footer>
      </div>
    </main>
  );
}
