"use client";

import { ExecutorCompletionQueueProvider } from "@/components/ExecutorCompletionQueueProvider";
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import type { User } from "@/types/auth";
import { authenticatedFetch } from "@/lib/authenticatedFetch";

import {
  Building2,
  ChartNoAxesCombined,
  ChevronRight,
  CircleUserRound,
  ClipboardList,
  HardHat,
  Flag,
  Headset,
  LayoutDashboard,
  ListTodo,
  Map,
  MapPinned,
  Network,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import { isPanelUserRole, type PanelUserRole } from "@/lib/authRoles";
import { useAuthStore } from "@/store/authStore";
import { useDashboardNoticeStore } from "@/store/dashboardNoticeStore";
import { NotificationBell } from "@/components/NotificationBell";
import { ThemeToggle } from "@/components/ThemeToggle";

const menuIconByHref: Record<string, LucideIcon> = {
  "/dashboard": LayoutDashboard,
  "/dashboard/assigned-requests": ListTodo,
  "/dashboard/requests": ClipboardList,
  "/dashboard/support": Headset,
  "/dashboard/map": MapPinned,
  "/dashboard/users": UsersRound,
  "/dashboard/abuse-reports": Flag,
  "/dashboard/municipalities": Building2,
  "/dashboard/reports": ChartNoAxesCombined,
  "/dashboard/departments": Network,
  "/dashboard/municipality-regions": Map,
  "/dashboard/executors": HardHat,
  "/dashboard/profile": CircleUserRound,
};

let authCheckPromise: Promise<User | null> | null = null;

function getAuthUserFromSession() {
  if (!authCheckPromise) {
    authCheckPromise = authenticatedFetch("/api/auth/me", {
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) {
          return null;
        }

        const data = await response.json();

        if (!isPanelUserRole(data.user?.role)) {
          return null;
        }

        return data.user as User;
      })
      .catch(() => null)
      .finally(() => {
        authCheckPromise = null;
      });
  }

  return authCheckPromise;
}

function getRoleLabel(role: string) {
  const labels: Record<string, string> = {
    ADMIN: "Administrador",
    MANAGER: "Gestor municipal",
    DEPARTMENT_MANAGER: "Responsável de Secretaria",
    EXECUTOR: "Executor",
  };

  return labels[role] ?? "Usuário";
}

function getUserInitial(name?: string) {
  const trimmedName = name?.trim();

  if (!trimmedName) {
    return "U";
  }

  return trimmedName.charAt(0).toUpperCase();
}

function SidebarLogo() {
  return (
    <Link
      href="/dashboard"
      className="block rounded-2xl border border-green-100 bg-gradient-to-br from-green-50 via-white to-emerald-50 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-green-900/40 dark:from-slate-800 dark:via-slate-900 dark:to-green-950/40"
    >
      <Image
        src="/logo-urbanize-3.png"
        alt="Urbanize"
        width={220}
        height={72}
        className="h-auto w-full object-contain dark:hidden"
      />

      <Image
        src="/logo-transparente-dark.png"
        alt="Urbanize"
        width={220}
        height={72}
        className="hidden h-auto w-full object-contain dark:block"
      />
    </Link>
  );
}

function SidebarUserInfo({
  user,
  onNavigate,
}: {
  user: { name: string; role: string } | null;
  onNavigate?: () => void;
}) {
  return (
    <div className="shrink-0 border-t border-slate-200 pt-5 dark:border-slate-800">
      <Link
        href="/dashboard/profile"
        onClick={onNavigate}
        aria-label="Abrir meu perfil"
        className="group flex items-center gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-100 transition hover:bg-green-50 hover:ring-green-100 focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-slate-800/70 dark:ring-slate-700/70 dark:hover:bg-green-950/40 dark:hover:ring-green-900/60"
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-green-700 to-emerald-500 text-sm font-bold text-white shadow-lg shadow-green-900/20">
          {getUserInitial(user?.name)}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
            {user?.name ?? "Usuário"}
          </p>

          <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
            {user?.role ? (
              getRoleLabel(user.role)
            ) : (
              <LoadingSpinner
                size="sm"
                label="Carregando perfil do usuário"
              />
            )}
          </p>
        </div>

        <ChevronRight
          className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-green-700 dark:group-hover:text-green-400"
          aria-hidden="true"
        />
      </Link>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [role, setRole] = useState<PanelUserRole | null>(null);

  const pathname = usePathname();
  const router = useRouter();

  const logout = useAuthStore((state) => state.logout);
  const setAuth = useAuthStore((state) => state.setAuth);
  const authUser = useAuthStore((state) => state.user);
  const notice = useDashboardNoticeStore((state) => state.notice);
  const dismissNotice = useDashboardNoticeStore((state) => state.dismissNotice);

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  useEffect(() => {
    let isMounted = true;

    async function loadUserRole() {
      const user = await getAuthUserFromSession();

      if (!isMounted) {
        return;
      }

      if (!user) {
        await logout();
        router.push("/login");
        return;
      }

      if (!isPanelUserRole(user.role)) {
        await logout();
        router.push("/login");
        return;
      }

      setRole(user.role);
      setAuth(user);
    }

    loadUserRole();

    return () => {
      isMounted = false;
    };
  }, [logout, router, setAuth]);

  const menuItems =
    role === "EXECUTOR"
      ? [
          {
            label: "Minhas solicitações",
            href: "/dashboard/assigned-requests",
          },
          { label: "Dashboard", href: "/dashboard" },
          { label: "Perfil", href: "/dashboard/profile" },
        ]
      : role === "DEPARTMENT_MANAGER"
        ? [
            { label: "Dashboard", href: "/dashboard" },
            {
              label: "Solicitações",
              href: "/dashboard/requests",
            },
            {
              label: "Atendimento e Suporte",
              href: "/dashboard/support",
            },
            { label: "Mapa", href: "/dashboard/map" },
            { label: "Executores", href: "/dashboard/executors" },
            { label: "Perfil", href: "/dashboard/profile" },
          ]
        : [
            { label: "Dashboard", href: "/dashboard" },
            { label: "Solicitações", href: "/dashboard/requests" },
            {
              label: "Atendimento e Suporte",
              href: "/dashboard/support",
            },
            { label: "Mapa", href: "/dashboard/map" },
            { label: "Usuários", href: "/dashboard/users" },
            { label: "Sinalizações de abuso", href: "/dashboard/abuse-reports" },
            ...(role === "ADMIN"
              ? [
                  { label: "Municípios", href: "/dashboard/municipalities" },
                  { label: "Secretarias", href: "/dashboard/departments" },
                  { label: "Perfil", href: "/dashboard/profile" },
                ]
              : []),
            ...(role === "MANAGER"
              ? [
                  { label: "Relatórios", href: "/dashboard/reports" },
                  { label: "Secretarias", href: "/dashboard/departments" },
                  {
                    label: "Distritos",
                    href: "/dashboard/municipality-regions",
                  },
                  { label: "Executores", href: "/dashboard/executors" },
                  { label: "Perfil", href: "/dashboard/profile" },
                ]
              : []),
          ];

  function renderNavigation() {
    return (
      <nav className="mt-6 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1" style={{ scrollbarWidth: "thin" }}>
        {menuItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
          const Icon = menuIconByHref[item.href] ?? LayoutDashboard;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              onClick={() => setIsMenuOpen(false)}
              className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                isActive
                  ? "bg-green-50 text-green-700 shadow-sm ring-1 ring-green-100 dark:bg-green-900/40 dark:text-green-200 dark:ring-green-800/60"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span className="min-w-0 leading-snug">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    );
  }

  function renderSidebarContent() {
    return (
      <div className="flex h-full flex-col">
        <div className="space-y-4">
          <SidebarLogo />

          <div className="flex items-center justify-between gap-3 px-1">
            <span className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">
              Menu
            </span>

            <ThemeToggle compact />
          </div>
        </div>

        {renderNavigation()}

        <SidebarUserInfo
          user={authUser}
          onNavigate={() => setIsMenuOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 transition-colors dark:bg-slate-950 md:flex">
      <aside className="hidden h-screen w-64 shrink-0 border-r border-slate-200 bg-white p-6 transition-colors dark:border-slate-800 dark:bg-slate-900 md:sticky md:top-0 md:block">
        {renderSidebarContent()}
      </aside>

      {isMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setIsMenuOpen(false)}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />

          <aside className="relative flex h-full w-72 max-w-[85%] animate-[fadeIn_0.25s_ease-out] flex-col bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <SidebarLogo />
              </div>

              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-200 focus:outline-none focus:ring-4 focus:ring-green-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:focus:ring-green-900/50"
              >
                ✕
              </button>
            </div>

            {renderNavigation()}

            <SidebarUserInfo
              user={authUser}
              onNavigate={() => setIsMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 transition-colors dark:border-slate-800 dark:bg-slate-900 md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              className="rounded-xl bg-green-50 px-3 py-2 text-lg font-bold text-green-700 transition hover:bg-green-100 focus:outline-none focus:ring-4 focus:ring-green-100 dark:bg-green-900/40 dark:text-green-200 dark:hover:bg-green-900/60 dark:focus:ring-green-900/50 md:hidden"
            >
              ☰
            </button>

            <span className="text-sm text-slate-500 dark:text-slate-300">
              {role === "EXECUTOR"
                ? "Painel do Executor"
                : role === "DEPARTMENT_MANAGER"
                  ? "Painel da Secretaria"
                  : "Painel Administrativo"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="md:hidden">
              <ThemeToggle compact />
            </div>

            <NotificationBell />

            <button
              onClick={handleLogout}
              className="rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-red-500/20 transition-all duration-300 hover:scale-105 hover:bg-red-600 hover:shadow-xl hover:shadow-red-500/30 focus:outline-none focus:ring-4 focus:ring-red-100 active:scale-95 dark:focus:ring-red-900/40"
            >
              Sair
            </button>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 md:p-8">
          {notice && notice.destination === pathname && notice.userId === authUser?.id && (
            <div
              role="status"
              className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <p>{notice.message}</p>
              <button
                type="button"
                onClick={dismissNotice}
                aria-label="Fechar aviso"
                className="rounded-lg px-2 py-1 hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-600 dark:hover:bg-amber-900/40"
              >
                ✕
              </button>
            </div>
          )}
          {authUser?.role === "EXECUTOR" ? (
            <ExecutorCompletionQueueProvider key={authUser.id} userId={authUser.id}>
              {children}
            </ExecutorCompletionQueueProvider>
          ) : children}
        </main>
      </div>
    </div>
  );
}
