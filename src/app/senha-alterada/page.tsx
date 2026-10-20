"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { CheckCircle2, LogIn, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";

const REDIRECT_DELAY_SECONDS = 5;

export default function PasswordChangedPage() {
  const router = useRouter();
  const [secondsRemaining, setSecondsRemaining] = useState(
    REDIRECT_DELAY_SECONDS,
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    router.prefetch("/login");

    const intervalId = window.setInterval(() => {
      setSecondsRemaining((current) => Math.max(current - 1, 0));
    }, 1000);

    const redirectId = window.setTimeout(() => {
      router.replace("/login");
    }, REDIRECT_DELAY_SECONDS * 1000);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(redirectId);
    };
  }, [router]);

  const secondsLabel =
    secondsRemaining === 1 ? "segundo" : "segundos";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-100 px-4 py-10 transition-colors dark:bg-slate-950">
      <div
        className="pointer-events-none absolute -left-24 top-0 h-80 w-80 rounded-full bg-green-200/50 blur-3xl dark:bg-green-900/20"
        aria-hidden="true"
      />

      <div
        className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl dark:bg-emerald-900/20"
        aria-hidden="true"
      />

      <section className="relative w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <div className="mx-auto mb-8 w-52 rounded-2xl border border-green-100 bg-gradient-to-br from-green-50 via-white to-emerald-50 p-4 shadow-sm dark:border-green-900/50 dark:from-slate-800 dark:via-slate-900 dark:to-green-950/40">
          <Image
            src="/logo-urbanize-3.png"
            alt="Urbanize"
            width={220}
            height={72}
            className="h-auto w-full object-contain dark:hidden"
            priority
          />

          <Image
            src="/logo-transparente-dark.png"
            alt="Urbanize"
            width={220}
            height={72}
            className="hidden h-auto w-full object-contain dark:block"
            priority
          />
        </div>

        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-green-700 ring-8 ring-green-50 dark:bg-green-950 dark:text-green-300 dark:ring-green-950/50">
          <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
        </div>

        <p className="mt-8 text-sm font-bold uppercase tracking-[0.2em] text-green-700 dark:text-green-400">
          Segurança da conta
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
          Senha alterada com sucesso
        </h1>

        <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">
          Sua senha foi atualizada e sua sessão foi encerrada para proteger a
          conta. Entre novamente utilizando a nova senha.
        </p>

        <div className="mt-7 flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-left dark:border-green-900/60 dark:bg-green-950/40">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-green-700 dark:text-green-400"
            aria-hidden="true"
          />

          <p className="text-sm leading-6 text-green-800 dark:text-green-200">
            Todas as sessões anteriores foram invalidadas por segurança.
          </p>
        </div>

        <div
          className="mt-7 rounded-2xl bg-slate-50 px-5 py-4 dark:bg-slate-950/70"
          aria-live="polite"
          aria-atomic="true"
        >
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Você será direcionado para a tela de login em
          </p>

          <p className="mt-1 text-2xl font-bold text-green-700 dark:text-green-400">
            {secondsRemaining} {secondsLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.replace("/login")}
          className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-green-900/15 transition hover:-translate-y-0.5 hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-100 dark:hover:bg-green-600 dark:focus:ring-green-950"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          Ir para o login agora
        </button>
      </section>
    </main>
  );
}
