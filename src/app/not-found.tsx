import Image from "next/image";
import Link from "next/link";

import { ThemeToggle } from "@/components/ThemeToggle";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.18),transparent_32%),linear-gradient(135deg,#f8fafc_0%,#ecfdf5_48%,#f7fee7_100%)] text-slate-950 transition dark:bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_34%),linear-gradient(135deg,#020617_0%,#0f172a_52%,#052e16_100%)] dark:text-white">
      <div className="pointer-events-none absolute -left-40 top-16 h-96 w-96 rounded-full bg-emerald-300/30 blur-3xl dark:bg-emerald-400/10" />
      <div className="pointer-events-none absolute -right-44 bottom-0 h-[28rem] w-[28rem] rounded-full bg-lime-300/35 blur-3xl dark:bg-lime-400/10" />

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between">
          <Link
            href="/"
            className="group flex items-center gap-3"
            aria-label="Voltar para o início do Urbanize"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-lg shadow-emerald-950/10 ring-1 ring-emerald-100 transition group-hover:-translate-y-0.5 dark:bg-white/10 dark:ring-white/10">
              <Image
                src="/logo-transparente.png"
                alt="Logo Urbanize"
                width={36}
                height={36}
                priority
                className="h-9 w-9 object-contain"
              />
            </div>

            <div>
              <strong className="block text-xl font-black leading-none tracking-tight">
                Urbanize
              </strong>
              <span className="mt-1 block text-xs font-black text-emerald-700 dark:text-emerald-300">
                Gestão Urbana
              </span>
            </div>
          </Link>

          <ThemeToggle compact />
        </header>

        <section className="flex flex-1 items-center justify-center py-12 sm:py-16">
          <div className="grid w-full items-center gap-12 lg:grid-cols-[1fr_0.85fr]">
            <div className="text-center lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-4 py-2 text-xs font-black text-emerald-700 shadow-sm backdrop-blur dark:border-emerald-400/20 dark:bg-white/10 dark:text-emerald-300 sm:text-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_18px_rgba(16,185,129,0.95)]" />
                Página não encontrada
              </span>

              <p className="mt-8 bg-gradient-to-r from-emerald-500 via-green-500 to-lime-400 bg-clip-text text-8xl font-black leading-none tracking-[-0.08em] text-transparent sm:text-9xl lg:text-[10rem]">
                404
              </p>

              <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                Ops! Essa página não existe.
              </h1>

              <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg lg:mx-0">
                O endereço que você tentou acessar pode ter sido movido,
                removido ou nunca ter existido. Você pode voltar para o início
                ou acessar o painel do Urbanize.
              </p>

              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <Link
                  href="/"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-emerald-500 px-7 py-3 text-sm font-black text-slate-950 shadow-xl shadow-emerald-900/20 transition hover:-translate-y-0.5 hover:bg-emerald-400 active:scale-95"
                >
                  Voltar para o início
                </Link>

                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-slate-200 bg-white/75 px-7 py-3 text-sm font-black text-slate-800 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50 active:scale-95 dark:border-white/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                >
                  Acessar o painel
                </Link>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
              <div className="absolute -inset-5 rounded-[3rem] bg-gradient-to-br from-emerald-400/20 to-lime-300/20 blur-2xl dark:from-emerald-400/10 dark:to-lime-400/10" />

              <div className="relative overflow-hidden rounded-[2.5rem] border border-white/80 bg-white/75 p-8 shadow-2xl shadow-emerald-950/10 backdrop-blur-2xl dark:border-white/10 dark:bg-white/10 dark:shadow-black/30 sm:p-10">
                <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-[2rem] bg-emerald-50 shadow-inner ring-1 ring-emerald-100 dark:bg-emerald-400/10 dark:ring-emerald-400/20">
                  <Image
                    src="/logo-transparente.png"
                    alt=""
                    width={76}
                    height={76}
                    className="h-20 w-20 object-contain"
                  />
                </div>

                <div className="mt-10 space-y-4">
                  <div className="h-4 w-3/4 rounded-full bg-slate-200 dark:bg-white/10" />
                  <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-white/5" />
                  <div className="h-3 w-5/6 rounded-full bg-slate-100 dark:bg-white/5" />
                </div>

                <div className="mt-8 grid grid-cols-3 gap-3">
                  <div className="h-20 rounded-2xl bg-emerald-100/80 dark:bg-emerald-400/10" />
                  <div className="h-20 rounded-2xl bg-green-100/80 dark:bg-green-400/10" />
                  <div className="h-20 rounded-2xl bg-lime-100/80 dark:bg-lime-400/10" />
                </div>

                <div className="mt-8 flex items-end gap-2">
                  <div className="h-10 flex-1 rounded-t-xl bg-emerald-200 dark:bg-emerald-400/20" />
                  <div className="h-16 flex-1 rounded-t-xl bg-emerald-300 dark:bg-emerald-400/30" />
                  <div className="h-12 flex-1 rounded-t-xl bg-lime-300 dark:bg-lime-400/25" />
                  <div className="h-20 flex-1 rounded-t-xl bg-emerald-400 dark:bg-emerald-400/40" />
                  <div className="h-14 flex-1 rounded-t-xl bg-green-300 dark:bg-green-400/30" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <footer className="pb-2 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
          Urbanize · Gestão urbana mais simples, rápida e transparente.
        </footer>
      </div>
    </main>
  );
}
