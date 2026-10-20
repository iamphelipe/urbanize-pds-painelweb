import Image from "next/image";
import Link from "next/link";

import { LandingAppDownloadSection, SiteFooter } from "@/components/LandingAppAndFooter";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { SmoothAnchor } from "@/components/SmoothAnchor";
import { ThemeToggle } from "@/components/ThemeToggle";

const metrics = [
  { value: "360°", label: "visão da cidade" },
  { value: "Multi", label: "prefeituras" },
  { value: "Dados", label: "para decisões" },
];

const features = [
  {
    title: "Solicitações centralizadas",
    description:
      "Organize demandas urbanas em um painel único, com filtros por status, bairro, categoria e município.",
  },
  {
    title: "Gestão por Secretarias",
    description:
      "Encaminhe cada solicitação para a Secretaria responsável, com organização por município, categoria e área de atuação.",
  },
  {
    title: "Acompanhamento por status",
    description:
      "Acompanhe da triagem da prefeitura à validação da Secretaria, incluindo atribuição, execução e possíveis devoluções.",
  },
  {
    title: "Conclusão com evidências",
    description:
      "Executores enviam fotos e observações do serviço para que a Secretaria responsável aprove ou solicite ajustes.",
  },
  {
    title: "Histórico completo",
    description:
      "Preserve encaminhamentos, prioridades, responsáveis, tentativas de conclusão e decisões tomadas durante o atendimento.",
  },
  {
    title: "Gestão por dados",
    description:
      "Transforme solicitações em indicadores para apoiar decisões mais rápidas e eficientes em cada área do município.",
  },
];

const steps = [
  {
    title: "Cidadão registra",
    description:
      "O cidadão envia uma solicitação pelo app informando categoria, endereço, descrição e imagens.",
  },
  {
    title: "Prefeitura analisa",
    description:
      "O gestor municipal faz a triagem, define a prioridade e encaminha a solicitação para a Secretaria responsável.",
  },
  {
    title: "Secretaria organiza",
    description:
      "O responsável da Secretaria organiza o atendimento e atribui a demanda aos executores da sua área.",
  },
  {
    title: "Executor atende",
    description:
      "O executor realiza o serviço, atualiza o andamento e envia a conclusão com fotos e observações.",
  },
  {
    title: "Secretaria valida",
    description:
      "A Secretaria aprova as evidências ou devolve o atendimento ao executor com o motivo dos ajustes necessários.",
  },
  {
    title: "Cidadão acompanha",
    description:
      "O cidadão acompanha os status e o histórico da solicitação até a conclusão definitiva do atendimento.",
  },
];

const audiences = [
  "Cidadãos",
  "Gestores municipais",
  "Responsáveis de Secretaria",
  "Equipes executoras",
  "Administradores Urbanize",
];

export function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-clip md:pt-20 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.18),transparent_32%),linear-gradient(135deg,#f8fafc_0%,#ecfdf5_48%,#f7fee7_100%)] text-slate-950 transition dark:bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_34%),linear-gradient(135deg,#020617_0%,#0f172a_52%,#052e16_100%)] dark:text-white">
      <div className="pointer-events-none fixed -left-40 top-28 h-96 w-96 rounded-full bg-emerald-300/30 blur-3xl dark:bg-emerald-400/10" />
      <div className="pointer-events-none fixed -right-44 top-56 h-[28rem] w-[28rem] rounded-full bg-lime-300/35 blur-3xl dark:bg-lime-400/10" />

      <header className="relative z-40 md:fixed md:inset-x-0 md:top-0 border-b border-white/70 bg-white/75 shadow-sm shadow-emerald-950/5 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/70 dark:shadow-black/20">
        <nav className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="group flex min-w-0 items-center gap-2 sm:gap-3"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 sm:rounded-2xl bg-white shadow-lg shadow-emerald-950/10 ring-1 ring-emerald-100 transition group-hover:-translate-y-0.5 dark:bg-white/10 dark:ring-white/10">
              <Image
                src="/logo-transparente.png"
                alt="Logo Urbanize"
                width={36}
                height={36}
                priority
                className="h-8 w-8 object-contain sm:h-9 sm:w-9"
              />
            </div>

            <div>
              <strong className="block text-lg font-black leading-none tracking-tight sm:text-xl">
                Urbanize
              </strong>
              <span className="hidden text-xs font-black text-emerald-700 dark:text-emerald-300 sm:block">
                Gestão Urbana
              </span>
            </div>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-black text-slate-600 dark:text-slate-300 md:flex">
            <SmoothAnchor
              href="#como-funciona"
              className="transition hover:text-emerald-600 dark:hover:text-emerald-300"
            >
              Como funciona
            </SmoothAnchor>
            <SmoothAnchor
              href="#recursos"
              className="transition hover:text-emerald-600 dark:hover:text-emerald-300"
            >
              Recursos
            </SmoothAnchor>
            <SmoothAnchor
              href="#beneficios"
              className="transition hover:text-emerald-600 dark:hover:text-emerald-300"
            >
              Benefícios
            </SmoothAnchor>
            <SmoothAnchor
              href="#aplicativo"
              className="transition hover:text-emerald-600 dark:hover:text-emerald-300"
            >
              Aplicativo
            </SmoothAnchor>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <ThemeToggle compact />

            <Link
              href="/login"
              className="rounded-full bg-emerald-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg shadow-emerald-900/20 transition hover:-translate-y-0.5 hover:bg-emerald-400 active:scale-95 sm:px-6 sm:py-3 sm:text-sm"
            >
              <span className="sm:hidden">Painel</span>
              <span className="hidden sm:inline">Acessar painel</span>
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative z-10 mx-auto grid min-h-[calc(100vh-5rem)] w-full max-w-7xl items-center gap-14 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.04fr_0.96fr] lg:px-8">
        <div className="urbanize-landing-motion animate-[urbanizeLandingReveal_0.8s_ease-out_both]">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 max-w-full px-3 py-2 text-xs sm:px-4 sm:text-sm font-black text-emerald-700 shadow-sm shadow-emerald-950/5 backdrop-blur dark:border-emerald-400/20 dark:bg-white/10 dark:text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_18px_rgba(16,185,129,0.95)]" />
            Plataforma para cidades inteligentes
          </span>

          <h1 className="mt-8 max-w-4xl text-4xl font-black leading-[1.05] tracking-tight min-[420px]:text-5xl sm:text-6xl sm:leading-[1.03] lg:text-7xl">
            Gestão urbana mais{" "}
            <span className="bg-gradient-to-r from-emerald-500 via-green-500 to-lime-400 bg-clip-text text-transparent">
              simples, rápida e transparente.
            </span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-7 sm:text-lg sm:leading-8 text-slate-600 dark:text-slate-300">
            O Urbanize conecta cidadãos, prefeituras, Secretarias municipais e
            equipes de execução em um único fluxo para registrar, encaminhar,
            atender e acompanhar solicitações urbanas com eficiência e
            rastreabilidade.
          </p>

          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-8 py-4 text-sm font-black text-slate-950 shadow-xl shadow-emerald-900/20 transition hover:-translate-y-0.5 hover:bg-emerald-400 active:scale-95"
            >
              Acessar painel
            </Link>

            <SmoothAnchor
              href="#como-funciona"
              className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white/75 px-8 py-4 text-sm font-black text-slate-800 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50 active:scale-95 dark:border-white/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
            >
              Conhecer o sistema
            </SmoothAnchor>
          </div>

          <div className="mt-10 grid max-w-2xl gap-4 sm:grid-cols-3">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-3xl border border-white/80 bg-white/70 p-5 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/10"
              >
                <strong className="block text-2xl font-black text-emerald-600 dark:text-emerald-300">
                  {metric.value}
                </strong>
                <span className="mt-1 block text-xs font-black text-slate-500 dark:text-slate-300">
                  {metric.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="urbanize-landing-motion relative animate-[urbanizeLandingReveal_0.9s_ease-out_0.12s_both]">
          <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-emerald-400/20 to-lime-300/20 blur-2xl dark:from-emerald-400/10 dark:to-lime-400/10" />

          <div className="relative overflow-hidden rounded-[2.5rem] border border-white/80 bg-white/75 p-6 shadow-2xl shadow-emerald-950/10 backdrop-blur-2xl dark:border-white/10 dark:bg-white/10 dark:shadow-black/30">
            <div className="absolute inset-x-0 top-0 h-px overflow-hidden">
              <div className="h-full w-1/2 animate-[urbanizeLandingShimmer_3s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-emerald-300 to-transparent" />
            </div>

            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-black text-slate-500 dark:text-slate-300">
                  Painel Urbanize
                </p>
                <h2 className="mt-1 text-2xl font-black">Visão da cidade</h2>
              </div>

              <div className="rounded-full bg-emerald-100 px-4 py-2 text-xs font-black text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                Online
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {features.slice(0, 3).map((feature, index) => (
                <div
                  key={feature.title}
                  className="rounded-3xl border border-emerald-100 bg-white/85 p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-950/5 dark:border-white/10 dark:bg-slate-950/45"
                >
                  <div
                    className={`mb-4 h-2 rounded-full bg-gradient-to-r from-emerald-500 to-lime-400 ${
                      index === 0 ? "w-16" : index === 1 ? "w-20" : "w-12"
                    }`}
                  />
                  <h3 className="text-base font-black">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
                    {feature.description}
                  </p>
                </div>
              ))}

              <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-500 to-lime-400 p-5 text-slate-950 shadow-xl shadow-emerald-900/20 dark:border-white/10">
                <p className="text-sm font-black">
                  Solicitações acompanhadas por status
                </p>
                <div className="mt-6 space-y-3">
                  <div className="h-3 w-full rounded-full bg-slate-950/20">
                    <div className="h-3 w-4/5 rounded-full bg-slate-950" />
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-950/20">
                    <div className="h-3 w-3/5 rounded-full bg-slate-950" />
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-950/20">
                    <div className="h-3 w-2/5 rounded-full bg-slate-950" />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-3xl border border-emerald-100 bg-slate-950 p-5 text-white dark:border-white/10">
              <p className="text-sm font-black text-emerald-300">
                Mapa, histórico e dashboards
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Acompanhe as demandas da cidade do registro até a conclusão, com
                indicadores para apoiar decisões da gestão pública.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="como-funciona"
        className="relative z-10 mx-auto w-full max-w-7xl scroll-mt-28 px-6 py-20 lg:px-8"
      >
        <div className="max-w-3xl">
          <span className="text-sm font-black uppercase tracking-[0.25em] text-emerald-600 dark:text-emerald-300">
            Como funciona
          </span>
          <h2 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">
            Um fluxo claro para transformar problemas urbanos em ações.
          </h2>
          <p className="mt-5 text-base leading-8 text-slate-600 dark:text-slate-300">
            O Urbanize organiza o atendimento desde o registro pelo cidadão,
            passando pela triagem da prefeitura, operação da Secretaria,
            execução do serviço e validação da conclusão.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="urbanize-landing-motion rounded-[2rem] border border-white/80 bg-white/75 p-6 shadow-sm backdrop-blur transition hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-950/5 dark:border-white/10 dark:bg-white/10"
              style={{
                animation: `urbanizeLandingReveal 0.7s ease-out ${index * 0.08}s both`,
              }}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-sm font-black text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                {index + 1}
              </span>
              <h3 className="mt-5 text-lg font-black">{step.title}</h3>
              <p className="mt-3 text-sm font-semibold leading-6 text-slate-600 dark:text-slate-300">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="recursos"
        className="relative z-10 mx-auto w-full max-w-7xl scroll-mt-28 px-6 py-20 lg:px-8"
      >
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
          <div>
            <span className="text-sm font-black uppercase tracking-[0.25em] text-emerald-600 dark:text-emerald-300">
              Recursos
            </span>
            <h2 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">
              Tudo que a gestão precisa para acompanhar a cidade.
            </h2>
          </div>

          <p className="text-base leading-8 text-slate-600 dark:text-slate-300">
            O painel integra gestores municipais, responsáveis de Secretaria e
            equipes executoras, mantendo atribuições, evidências e decisões
            acessíveis, organizadas e seguras.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-[2rem] border border-white/80 bg-white/75 p-7 shadow-sm backdrop-blur transition hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-950/5 dark:border-white/10 dark:bg-white/10"
            >
              <div className="mb-5 h-2 w-20 rounded-full bg-gradient-to-r from-emerald-500 to-lime-400" />
              <h3 className="text-xl font-black">{feature.title}</h3>
              <p className="mt-3 text-sm font-semibold leading-7 text-slate-600 dark:text-slate-300">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="beneficios"
        className="relative z-10 mx-auto w-full max-w-7xl scroll-mt-28 px-6 py-20 lg:px-8"
      >
        <div className="rounded-[2.5rem] border border-white/80 bg-white/75 p-8 shadow-xl shadow-emerald-950/5 backdrop-blur dark:border-white/10 dark:bg-white/10 lg:p-12">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <span className="text-sm font-black uppercase tracking-[0.25em] text-emerald-600 dark:text-emerald-300">
                Benefícios
              </span>
              <h2 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">
                Mais organização entre prefeitura e Secretarias. Mais clareza
                para o cidadão.
              </h2>
              <p className="mt-5 text-base leading-8 text-slate-600 dark:text-slate-300">
                Com o Urbanize, a cidade ganha processos mais claros,
                solicitações rastreáveis e uma gestão apoiada por dados.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                "Solicitações por bairro",
                "Fluxo por Secretarias",
                "Prioridade e controle por status",
                "Encaminhamento por categoria",
                "Executores por Secretaria",
                "Validação com evidências",
                "Histórico auditável",
                "Indicadores gerenciais",
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-emerald-100 bg-white/80 px-5 py-4 text-sm font-black text-slate-700 shadow-sm dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-200"
                >
                  ✓ {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto w-full max-w-7xl px-6 py-16 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {audiences.map((audience) => (
            <div
              key={audience}
              className="rounded-[2rem] border border-white/80 bg-white/65 p-6 text-center text-sm font-black shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/10"
            >
              {audience}
            </div>
          ))}
        </div>
      </section>

      <section className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-24 pt-10 lg:px-8">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-emerald-500 to-lime-400 p-8 text-center text-slate-950 shadow-2xl shadow-emerald-950/20 lg:p-14">
          <div className="pointer-events-none absolute left-10 top-10 h-24 w-24 rounded-full bg-white/20 blur-2xl" />
          <div className="pointer-events-none absolute bottom-0 right-16 h-32 w-32 rounded-full bg-slate-950/10 blur-2xl" />

          <div className="relative">
            <h2 className="text-4xl font-black tracking-tight sm:text-5xl">
              Pronto para acessar o painel?
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base font-semibold leading-8 text-slate-900/80">
              Entre no Urbanize para acompanhar solicitações, Secretarias,
              responsáveis, equipes executoras e indicadores de gestão urbana.
            </p>

            <Link
              href="/login"
              className="mt-8 inline-flex rounded-full bg-slate-950 px-8 py-4 text-sm font-black text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-slate-900 active:scale-95"
            >
              Acessar painel
            </Link>
          </div>
        </div>
      </section>
      <LandingAppDownloadSection />

      <SiteFooter />

      <ScrollToTopButton />
    </main>
  );
}

