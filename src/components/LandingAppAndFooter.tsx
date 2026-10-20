import Image from "next/image";
import Link from "next/link";
import {
  FileText,
  ShieldCheck,
  Smartphone,
  UserRoundX,
} from "lucide-react";

export function LandingAppDownloadSection() {
  return (
    <section
      id="aplicativo"
      className="relative z-10 mx-auto w-full max-w-7xl scroll-mt-28 px-6 pb-24 pt-4 lg:px-8"
    >
      <div className="relative overflow-hidden rounded-[2.5rem] border border-white/80 bg-white/75 p-8 shadow-xl shadow-emerald-950/10 backdrop-blur-2xl dark:border-white/10 dark:bg-white/10 lg:p-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-lime-300/30 blur-3xl dark:bg-lime-400/10" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-emerald-300/30 blur-3xl dark:bg-emerald-400/10" />

        <div className="relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
              Aplicativo do cidadão
            </span>

            <h2 className="mt-5 text-4xl font-black tracking-tight sm:text-5xl">
              Sua cidade na palma da sua mão.
            </h2>

            <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600 dark:text-slate-300">
              Registre problemas urbanos, envie fotos, informe a localização e
              acompanhe cada etapa da solicitação diretamente pelo aplicativo
              Urbanize.
            </p>

            <p className="mt-4 text-sm font-bold text-emerald-700 dark:text-emerald-300">
              Aplicativo apresentado como parte do projeto acadêmico.
            </p>
          </div>

          <div className="flex flex-col gap-4">
              <div className="rounded-2xl border border-white/15 bg-slate-950 p-6 text-white shadow-xl shadow-slate-950/20">
                <Smartphone aria-hidden="true" className="h-8 w-8 text-emerald-400" />
                <h3 className="mt-4 text-xl font-black">Aplicativo Urbanize</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Registro e acompanhamento de solicitações pelo cidadão.
                </p>
                <ul className="mt-5 space-y-3 text-sm font-semibold text-emerald-300">
                  <li>Registro com fotos e localização</li>
                  <li>Consulta do andamento da solicitação</li>
                  <li>Histórico de atendimento</li>
                </ul>
              </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative z-10 border-t border-white/10 bg-slate-950 text-white">
      <div className="mx-auto w-full max-w-7xl px-6 py-14 lg:px-8">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white ring-1 ring-white/10">
                <Image
                  src="/logo-transparente.png"
                  alt="Logo Urbanize"
                  width={38}
                  height={38}
                  className="h-9 w-9 object-contain"
                />
              </span>

              <span>
                <strong className="block text-xl font-black leading-none">
                  Urbanize
                </strong>
                <span className="mt-1 block text-xs font-black text-emerald-300">
                  Gestão Urbana
                </span>
              </span>
            </Link>

            <p className="mt-5 max-w-sm text-sm font-semibold leading-7 text-slate-400">
              Tecnologia para aproximar cidadãos e gestão pública, organizando
              solicitações urbanas com transparência e eficiência.
            </p>

            <p className="mt-4 max-w-sm text-sm font-semibold leading-7 text-slate-400">
              Equipe acadêmica: Phelipe, Alexandry, Letícia e Iury.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-black uppercase tracking-[0.22em] text-slate-400">
              Navegação
            </h2>

            <nav className="mt-5 flex flex-col gap-3 text-sm font-bold text-slate-300">
              <Link className="transition hover:text-emerald-300" href="/#como-funciona">
                Como funciona
              </Link>
              <Link className="transition hover:text-emerald-300" href="/#recursos">
                Recursos
              </Link>
              <Link className="transition hover:text-emerald-300" href="/#beneficios">
                Benefícios
              </Link>
              <Link className="transition hover:text-emerald-300" href="/#aplicativo">
                Aplicativo
              </Link>
            </nav>
          </div>

          <div>
            <h2 className="text-xs font-black uppercase tracking-[0.22em] text-slate-400">
              Privacidade e conta
            </h2>

            <nav className="mt-5 flex flex-col gap-4 text-sm font-bold text-slate-300">
              <Link
                className="inline-flex items-center gap-2 transition hover:text-emerald-300"
                href="/politica-de-privacidade"
              >
                <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                Política de Privacidade
              </Link>

              <Link
                className="inline-flex items-center gap-2 transition hover:text-emerald-300"
                href="/termos-de-uso"
              >
                <FileText aria-hidden="true" className="h-4 w-4" />
                Termos de Uso
              </Link>

              <Link
                className="inline-flex items-center gap-2 transition hover:text-emerald-300"
                href="/exclusao-de-conta"
              >
                <UserRoundX aria-hidden="true" className="h-4 w-4" />
                Exclusão de conta
              </Link>
            </nav>
          </div>

          <div>
            <h2 className="text-xs font-black uppercase tracking-[0.22em] text-slate-400">
              Contato
            </h2>

            <p className="mt-5 text-sm text-slate-300">Suporte pelo grupo da disciplina e pelas issues do projeto acadêmico.</p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-7 text-xs font-semibold text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} Urbanize. Todos os direitos reservados.</p>
          <p>Plataforma tecnológica de gestão urbana.</p>
        </div>
      </div>
    </footer>
  );
}


