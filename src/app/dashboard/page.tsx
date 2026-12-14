"use client";

import Link from "next/link";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { useQuery } from "@tanstack/react-query";

import { useAuthStore } from "@/store/authStore";

import { getServiceRequestStatusLabel } from "@/lib/serviceRequestStatus";
import { ManagerStatusChart } from "@/components/dashboard/ManagerStatusChart";
import { ManagerCategoryChart } from "@/components/dashboard/ManagerCategoryChart";
import { ManagerDistrictChart } from "@/components/dashboard/ManagerDistrictChart";
import { ManagerLatestRequests } from "@/components/dashboard/ManagerLatestRequests";
import { ManagerMunicipalitySummary } from "@/components/dashboard/ManagerMunicipalitySummary";

import {
  getAdminDashboardStats,
  getManagerDashboardStats,
  getExecutorDashboardStats,
  getDepartmentDashboardStats,
  type DepartmentDashboardStats,
  type AdminDashboardStats,
  type ManagerDashboardStats,
  type ExecutorDashboardStats,
} from "@/services/dashboardService";

type UserRole = "ADMIN" | "MANAGER" | "DEPARTMENT_MANAGER" | "EXECUTOR";

export default function DashboardPage() {

  const user = useAuthStore((state) => state.user);

  const role: UserRole | null =
    user?.role === "ADMIN" ||
    user?.role === "MANAGER" ||
    user?.role === "EXECUTOR" ||
    user?.role === "DEPARTMENT_MANAGER"
      ? user.role
      : null;

  const { data, isLoading, isError } = useQuery<
    AdminDashboardStats | ManagerDashboardStats | DepartmentDashboardStats | ExecutorDashboardStats
  >({
    queryKey: ["dashboard-stats", user?.id, role, user?.municipalityId, user?.departmentId],
    queryFn: async () => {
      if (role === "MANAGER") return getManagerDashboardStats();
      if (role === "EXECUTOR") return getExecutorDashboardStats();
      if (role === "DEPARTMENT_MANAGER") return getDepartmentDashboardStats();

      return getAdminDashboardStats();
    },
    enabled: role !== null,
  });

  if (isLoading || !role) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner label="Carregando dashboard" />
      </div>
    );
  }

  if (isError || !data) {
    return <p className="text-red-600">Erro ao carregar dashboard.</p>;
  }

  const adminCards = [
    {
      title: "Usuários",
      value: (data as AdminDashboardStats).totalUsers,
      description: "Total de usuários cadastrados",
      icon: "👥",
      color: "from-blue-50 to-white",
      text: "text-blue-700",
    },
    {
      title: "Gestores",
      value: (data as AdminDashboardStats).totalManagers,
      description: "Gestores vinculados às prefeituras",
      icon: "🧑‍💼",
      color: "from-amber-50 to-white",
      text: "text-amber-700",
    },
    {
      title: "Municípios",
      value: (data as AdminDashboardStats).totalMunicipalities,
      description: "Prefeituras clientes ativas/inativas",
      icon: "🏛️",
      color: "from-green-50 to-white",
      text: "text-green-700",
    },
    {
      title: "Solicitações",
      value: (data as AdminDashboardStats).totalRequests,
      description: "Total de solicitações registradas",
      icon: "📋",
      color: "from-violet-50 to-white",
      text: "text-violet-700",
    },
    {
      title: "Pendentes",
      value: (data as AdminDashboardStats).pendingRequests,
      description: "Solicitações aguardando conclusão",
      icon: "⏳",
      color: "from-orange-50 to-white",
      text: "text-orange-700",
    },
    {
      title: "Concluídas",
      value: (data as AdminDashboardStats).completedRequests,
      description: "Solicitações finalizadas com sucesso",
      icon: "✅",
      color: "from-emerald-50 to-white",
      text: "text-emerald-700",
    },
    {
      title: "Canceladas",
      value: (data as AdminDashboardStats).canceledRequests,
      description: "Solicitações canceladas",
      icon: "🚫",
      color: "from-red-50 to-white",
      text: "text-red-700",
    },
  ];

  const managerStatusBreakdown = (data as ManagerDashboardStats).statusBreakdown ?? [];
  const managerCards = [
    {
      title: "Solicitações",
      value: (data as ManagerDashboardStats).totalRequests,
      description: "Total de solicitações da prefeitura",
      icon: "📋",
      color: "from-violet-50 to-white",
      text: "text-violet-700",
    },
    ...managerStatusBreakdown.map(({ status, total }) => ({
      title: getServiceRequestStatusLabel(status),
      value: total,
      description: "Solicitações neste status",
      icon: "📄",
      color: "from-blue-50 to-white",
      text: "text-blue-700",
    })),
  ];

  const executorCards = [
    {
      title: "Atribuídas",
      value: (data as ExecutorDashboardStats).totalAssigned,
      description: "Solicitações atribuídas a você",
      icon: "📌",
      color: "from-violet-50 to-white",
      text: "text-violet-700",
    },
    {
      title: "Aguardando início",
      value: (data as ExecutorDashboardStats).teamAssigned,
      description: "Solicitações prontas para iniciar",
      icon: "🛠️",
      color: "from-blue-50 to-white",
      text: "text-blue-700",
    },
    {
      title: "Em andamento",
      value: (data as ExecutorDashboardStats).inProgress,
      description: "Solicitações em execução",
      icon: "🚧",
      color: "from-orange-50 to-white",
      text: "text-orange-700",
    },
    {
      title: "Concluídas",
      value: (data as ExecutorDashboardStats).completed,
      description: "Solicitações finalizadas por você",
      icon: "✅",
      color: "from-emerald-50 to-white",
      text: "text-emerald-700",
    },
  ];

  const department = role === "DEPARTMENT_MANAGER" ? (data as DepartmentDashboardStats) : null;
  const departmentCards = department
    ? [
        { title: "Solicitações", value: department.totalRequests, description: "Total de solicitações da secretaria", icon: "📋" },
        { title: "Encaminhadas", value: department.forwardedToDepartment, description: "Encaminhadas à secretaria", icon: "📥" },
        { title: "Atribuídas", value: department.assignedToExecutor, description: "Atribuídas a executores", icon: "📌" },
        { title: "Em andamento", value: department.inProgress, description: "Em execução pela equipe", icon: "🚧" },
        { title: "Aguardando validação", value: department.waitingDepartmentValidation, description: "Conclusões aguardando sua revisão", icon: "🔎" },
        { title: "Concluídas", value: department.completed, description: "Serviços finalizados", icon: "✅" },
        { title: "Canceladas", value: department.canceled, description: "Solicitações canceladas", icon: "🚫" },
        { title: "Executores ativos", value: department.activeExecutors, description: "Executores ativos vinculados à secretaria", icon: "👥" },
      ].map((card) => ({ ...card, color: "from-emerald-50 to-white", text: "text-emerald-700" }))
    : [];

  const cards =
    role === "ADMIN"
      ? adminCards
      : role === "MANAGER"
        ? managerCards
        : department
          ? departmentCards
          : executorCards;

  return (
    <main className="animate-[fadeIn_0.6s_ease-out]">
      <div className="rounded-3xl border border-green-100 bg-gradient-to-r from-green-700 to-emerald-600 p-8 text-white shadow-xl shadow-green-900/10">
        <p className="text-sm font-medium text-green-100">
          {role === "ADMIN"
            ? "Painel administrativo"
            : role === "MANAGER"
              ? "Painel do gestor"
              : department?.department.name ?? "Painel do executor"}
        </p>

        <h1 className="mt-2 text-3xl font-bold md:text-5xl">
          Dashboard Urbanize
        </h1>

        <p className="mt-3 max-w-2xl text-sm text-green-50 md:text-base">
          {role === "ADMIN"
            ? "Acompanhe os principais indicadores do sistema."
            : role === "MANAGER"
              ? "Acompanhe as solicitações da sua prefeitura em tempo real."
              : department
                ? "Acompanhe as solicitações e a equipe da sua secretaria."
                : "Acompanhe as solicitações atribuídas a você e atualize o andamento dos serviços."}
        </p>
      </div>

      {role === "MANAGER" && (
        <ManagerMunicipalitySummary
          municipality={(data as ManagerDashboardStats).municipality}
          totalRequests={(data as ManagerDashboardStats).totalRequests}
          pendingRequests={(data as ManagerDashboardStats).pendingRequests}
        />
      )}

      <section className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className={`group rounded-3xl border border-slate-200 bg-gradient-to-br ${card.color} p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-slate-900/10 dark:border-slate-800 dark:hover:shadow-black/20`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-300">
                  {card.title}
                </p>

                <strong className="mt-3 block text-4xl font-bold text-slate-900 dark:text-slate-50">
                  {card.value}
                </strong>
              </div>

              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm transition group-hover:scale-110 dark:bg-slate-800 ${card.text}`}
              >
                {card.icon}
              </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-slate-500 dark:text-slate-300">
              {card.description}
            </p>
          </div>
        ))}
      </section>

      {department && (
        <section className="mt-8">
          <ManagerLatestRequests
            requests={department.latestRequests}
            scopeDescription="Solicitações mais recentes da sua secretaria"
          />
        </section>
      )}

      {role === "EXECUTOR" && (
        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-slate-50">
                Últimas solicitações atribuídas
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
                Acompanhe os serviços mais recentes vinculados ao seu usuário.
              </p>
            </div>

            <Link
              href="/dashboard/assigned-requests"
              className="rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-800"
            >
              Ver minhas solicitações
            </Link>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-300">
                  <th className="px-4 py-3 font-semibold">Descrição</th>
                  <th className="px-4 py-3 font-semibold">Endereço</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Atualizada em</th>
                  <th className="px-4 py-3 font-semibold">Ações</th>
                </tr>
              </thead>

              <tbody>
                {(data as ExecutorDashboardStats).latestRequests.map(
                  (request) => (
                    <tr
                      key={request.id}
                      className="border-b border-slate-100 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                    >
                      <td className="px-4 py-4 font-medium text-slate-800 dark:text-slate-100">
                        {request.description}
                      </td>

                      <td className="px-4 py-4 text-slate-500 dark:text-slate-300">
                        {request.street}, {request.district}
                      </td>

                      <td className="px-4 py-4">
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                          {request.status}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-slate-500 dark:text-slate-300">
                        {new Date(request.updatedAt).toLocaleDateString("pt-BR")}
                      </td>

                      <td className="px-4 py-4">
                        <Link
                          href={`/dashboard/assigned-requests/${request.id}`}
                          className="font-semibold text-green-700 hover:text-green-800"
                        >
                          Ver detalhes
                        </Link>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>

            {(data as ExecutorDashboardStats).latestRequests.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-300">
                Nenhuma solicitação atribuída até o momento.
              </p>
            )}
          </div>
        </section>
      )}

      {role === "MANAGER" && (
        <section className="mt-8 grid gap-6 xl:grid-cols-2">
          <ManagerStatusChart breakdown={managerStatusBreakdown} />

          <ManagerCategoryChart
            categories={(data as ManagerDashboardStats).categories}
          />
        </section>
      )}

      {role === "MANAGER" && (
        <section className="mt-8">
          <ManagerDistrictChart
            districts={(data as ManagerDashboardStats).districts}
          />
        </section>
      )}

      {role === "MANAGER" && (
        <section className="mt-8">
          <ManagerLatestRequests
            requests={(data as ManagerDashboardStats).latestRequests}
          />
        </section>
      )}
    </main>
  );
}
