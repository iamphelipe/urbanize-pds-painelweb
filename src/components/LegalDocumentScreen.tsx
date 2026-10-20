import Image from "next/image";
import Link from "next/link";
import {
  House,
  Gavel,
  Info,
  ShieldCheck,
  UserRoundX,
} from "lucide-react";

import { SiteFooter } from "@/components/LandingAppAndFooter";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { ThemeToggle } from "@/components/ThemeToggle";

export type LegalSection = {
  title: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
};

const legalIcons = {
  gavel: Gavel,
  "privacy-tip": ShieldCheck,
  "user-x": UserRoundX,
};

type LegalDocumentScreenProps = {
  icon: keyof typeof legalIcons;
  intro: string | readonly string[];
  sections: readonly LegalSection[];
  title: string;
  updatedAt: string;
  version?: string;
};

export function LegalDocumentScreen({
  icon,
  intro,
  sections,
  title,
  updatedAt,
  version,
}: LegalDocumentScreenProps) {
  const Icon = legalIcons[icon];
  const introParagraphs = Array.isArray(intro) ? intro : [intro];

  return (
    <>
      <main className="min-h-screen md:pt-20 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_34%),linear-gradient(135deg,#f8fafc_0%,#ecfdf5_52%,#f7fee7_100%)] text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.14),transparent_34%),linear-gradient(135deg,#020617_0%,#0f172a_55%,#052e16_100%)] dark:text-white">
        <header className="relative z-40 md:fixed md:inset-x-0 md:top-0 border-b border-white/70 bg-white/75 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/75">
          <nav className="mx-auto flex h-20 w-full max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-lg ring-1 ring-emerald-100 dark:bg-white/10 dark:ring-white/10">
                <Image
                  src="/logo-transparente.png"
                  alt="Logo Urbanize"
                  width={34}
                  height={34}
                  className="h-8 w-8 object-contain"
                  priority
                />
              </span>

              <span>
                <strong className="block text-lg font-black leading-none">
                  Urbanize
                </strong>
                <span className="mt-1 block text-xs font-black text-emerald-700 dark:text-emerald-300">
                  Gestão Urbana
                </span>
              </span>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
              <ThemeToggle compact />

              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2.5 text-xs font-black text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 dark:border-white/10 dark:bg-white/10 dark:text-white dark:hover:text-emerald-300 sm:text-sm"
              >
                <House aria-hidden="true" className="h-4 w-4" />
                <span className="hidden sm:inline">Página inicial</span>
                <span className="sm:hidden">Início</span>
              </Link>
            </div>
          </nav>
        </header>

        <article className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <header className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-emerald-500 to-lime-400 p-7 text-slate-950 shadow-2xl shadow-emerald-950/15 sm:p-10">
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/25 blur-3xl" />

            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/20">
                <Icon aria-hidden="true" className="h-8 w-8" />
              </span>

              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-900/65">
                  Urbanize
                </p>
                <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
                  {title}
                </h1>
                {version ? (
                  <p className="mt-2 text-sm font-semibold text-slate-900/70">
                    Versão {version}
                  </p>
                ) : null}
                <p className="mt-2 text-sm font-semibold text-slate-900/70">
                  Última atualização: {updatedAt}
                </p>
              </div>
            </div>
          </header>

          <div className="mt-6 flex items-start gap-3 rounded-3xl border border-emerald-200 bg-emerald-50/90 p-5 text-sm font-semibold leading-7 text-slate-700 shadow-sm dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-slate-200">
            <Info
              aria-hidden="true"
              className="mt-1 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300"
            />
            <div className="space-y-3">
              {introParagraphs.map((paragraph, paragraphIndex) => (
                <p key={paragraphIndex}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-5">
            {sections.map((section, sectionIndex) => (
              <section
                key={`${sectionIndex}-${section.title}`}
                className="rounded-[2rem] border border-white/80 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/10 sm:p-8"
              >
                <h2 className="text-xl font-black tracking-tight">
                  {section.title}
                </h2>

                {section.paragraphs?.map((paragraph, paragraphIndex) => (
                  <p
                    key={`${sectionIndex}-paragraph-${paragraphIndex}`}
                    className="mt-4 text-sm font-medium leading-7 text-slate-600 dark:text-slate-300 sm:text-base"
                  >
                    {paragraph}
                  </p>
                ))}

                {section.bullets?.length ? (
                  <ul className="mt-5 space-y-3">
                    {section.bullets.map((bullet, bulletIndex) => (
                      <li
                        key={`${sectionIndex}-bullet-${bulletIndex}`}
                        className="flex items-start gap-3 text-sm font-medium leading-7 text-slate-600 dark:text-slate-300 sm:text-base"
                      >
                        <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>
        </article>
      </main>

      <SiteFooter />

      <ScrollToTopButton />
    </>
  );
}
