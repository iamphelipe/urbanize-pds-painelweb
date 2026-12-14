"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { MapPin, RefreshCw } from "lucide-react";

import { serviceRequestStatusLabels } from "@/lib/serviceRequestStatus";
import {
  serviceRequestMapStatusColors,
  serviceRequestPriorityLabels,
} from "@/lib/serviceRequestMap";
import { getServiceRequestsMap } from "@/services/serviceRequestService";
import { useAuthStore } from "@/store/authStore";
import type {
  ServiceRequestMapItem,
  ServiceRequestPriority,
  ServiceRequestStatus,
} from "@/types/serviceRequest";

const ServiceRequestsMap = dynamic(
  () => import("@/components/map/ServiceRequestsMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] items-center justify-center rounded-2xl bg-slate-100 lg:h-[620px] dark:bg-slate-800">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-green-200 border-t-green-700" />
      </div>
    ),
  },
);

type StatusFilter = ServiceRequestStatus | "ALL";

type CategoryFilter = string;

type PriorityFilter = ServiceRequestPriority | "ALL";

function getCategoryFilterValue(
  request: Pick<ServiceRequestMapItem, "categoryId" | "categoryName">,
) {
  if (request.categoryId) {
    return request.categoryId;
  }

  return request.categoryName === "Outros"
    ? "OTHER"
    : `legacy:${request.categoryName}`;
}

export default function MapPage() {
  const user = useAuthStore((state) => state.user);
  const isDepartmentManager = user?.role === "DEPARTMENT_MANAGER";
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");

  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("ALL");

  const [departmentFilter, setDepartmentFilter] = useState("ALL");

  const {
    data: allRequests = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["service-requests", "map", user?.id, user?.role, user?.municipalityId, user?.departmentId],
    enabled: Boolean(user?.id),
    queryFn: () => getServiceRequestsMap(),
    staleTime: 30_000,
  });

  const departmentOptions = useMemo(() => {
    const departments = new Map<string, string>();

    for (const request of allRequests) {
      if (request.department) {
        departments.set(request.department.id, request.department.name);
      }
    }

    return Array.from(departments, ([id, name]) => ({
      id,
      name,
    })).sort((left, right) => left.name.localeCompare(right.name, "pt-BR"));
  }, [allRequests]);

  const categoryOptions = useMemo(() => {
    const categories = new Map<string, string>();

    for (const request of allRequests) {
      categories.set(
        getCategoryFilterValue(request),
        request.categoryName || "Sem categoria",
      );
    }

    return Array.from(categories, ([value, label]) => ({ value, label })).sort(
      (left, right) => left.label.localeCompare(right.label, "pt-BR"),
    );
  }, [allRequests]);

  const hasUnassignedRequests = allRequests.some(
    (request) => request.departmentId === null,
  );

  const requests = useMemo(
    () =>
      allRequests.filter((request) => {
        const matchesStatus =
          statusFilter === "ALL" || request.status === statusFilter;

        const matchesCategory =
          categoryFilter === "ALL" ||
          getCategoryFilterValue(request) === categoryFilter;

        const matchesPriority =
          priorityFilter === "ALL" || request.priority === priorityFilter;

        const matchesDepartment =
          isDepartmentManager || departmentFilter === "ALL" ||
          (departmentFilter === "UNASSIGNED"
            ? request.departmentId === null
            : request.departmentId === departmentFilter);

        return (
          matchesStatus &&
          matchesCategory &&
          matchesPriority &&
          matchesDepartment
        );
      }),
    [
      allRequests,
      categoryFilter,
      departmentFilter,
      isDepartmentManager,
      priorityFilter,
      statusFilter,
    ],
  );

  const hasActiveFilters =
    statusFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    priorityFilter !== "ALL" ||
    (!isDepartmentManager && departmentFilter !== "ALL");

  function clearFilters() {
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
    setPriorityFilter("ALL");
    setDepartmentFilter("ALL");
  }

  return (
    <section className="animate-[fadeIn_0.6s_ease-out]">
      <div className="rounded-3xl border border-green-100 bg-gradient-to-r from-green-700 to-emerald-600 p-8 text-white shadow-xl shadow-green-900/10">
        <div className="flex items-start gap-4">
          <div className="hidden rounded-2xl bg-white/15 p-3 sm:block">
            <MapPin className="h-7 w-7" aria-hidden="true" />
          </div>

          <div>
            <p className="text-sm font-medium text-green-100">
              Visão territorial
            </p>

            <h1 className="mt-2 text-3xl font-bold md:text-5xl">
              Mapa de solicitações
            </h1>

            <p className="mt-3 max-w-2xl text-sm text-green-50 md:text-base">
              {isDepartmentManager
                ? "Visualize no mapa as solicitações vinculadas à sua secretaria."
                : "Visualize onde os problemas urbanos foram registrados e acompanhe a situação de cada atendimento."}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className={`grid gap-4 md:grid-cols-2 ${isDepartmentManager ? "xl:grid-cols-3" : "xl:grid-cols-4"}`}>
          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Status
            </span>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:ring-green-950"
            >
              <option value="ALL">Todos os status</option>

              {Object.entries(serviceRequestStatusLabels).map(
                ([status, label]) => (
                  <option key={status} value={status}>
                    {label}
                  </option>
                ),
              )}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Categoria
            </span>

            <select
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value as CategoryFilter)
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:ring-green-950"
            >
              <option value="ALL">Todas as categorias</option>

              {categoryOptions.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Prioridade
            </span>

            <select
              value={priorityFilter}
              onChange={(event) =>
                setPriorityFilter(event.target.value as PriorityFilter)
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:ring-green-950"
            >
              <option value="ALL">Todas as prioridades</option>

              {Object.entries(serviceRequestPriorityLabels).map(
                ([priority, label]) => (
                  <option key={priority} value={priority}>
                    {label}
                  </option>
                ),
              )}
            </select>
          </label>

          {!isDepartmentManager && (
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Secretaria
              </span>

              <select
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:ring-green-950"
              >
                <option value="ALL">Todas as secretarias</option>

                {hasUnassignedRequests && (
                  <option value="UNASSIGNED">Sem secretaria</option>
                )}

                {departmentOptions.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Combine os filtros para localizar rapidamente as solicitações
            desejadas.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {isFetching && !isLoading && (
                <RefreshCw
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              {requests.length}{" "}
              {requests.length === 1 ? "solicitação" : "solicitações"}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition hover:border-green-300 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-green-800 dark:hover:bg-green-950/40 dark:hover:text-green-300"
              >
                Limpar filtros
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {isLoading && (
          <div className="flex h-[520px] items-center justify-center lg:h-[620px]">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-green-200 border-t-green-700" />
          </div>
        )}

        {isError && (
          <div className="flex h-[520px] flex-col items-center justify-center gap-4 rounded-2xl bg-red-50 p-6 text-center lg:h-[620px] dark:bg-red-950/30">
            <div>
              <p className="font-semibold text-red-700 dark:text-red-300">
                Não foi possível carregar o mapa.
              </p>

              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                Verifique a conexão e tente novamente.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void refetch()}
              className="rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-800"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {!isLoading && !isError && (
          <>
            {requests.length === 0 && (
              <div className="mb-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center dark:border-slate-700 dark:bg-slate-800">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Nenhuma solicitação encontrada.
                </p>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Tente alterar ou limpar os filtros.
                </p>
              </div>
            )}

            <ServiceRequestsMap requests={requests} />
          </>
        )}
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
          Legenda dos alfinetes
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Object.entries(serviceRequestStatusLabels).map(([status, label]) => (
            <div
              key={status}
              className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    serviceRequestMapStatusColors[
                      status as ServiceRequestStatus
                    ],
                }}
              />

              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
