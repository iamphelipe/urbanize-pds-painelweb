"use client";

import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { getReportOptions } from "@/services/managementReportService";
import { getServiceRequests, type ServiceRequestQueueFilters } from "@/services/serviceRequestService";
import { serviceRequestPriorityLabels } from "@/lib/serviceRequestMap";
import { useAuthStore } from "@/store/authStore";

import {
  getServiceRequestStatusLabel,
  getServiceRequestStatusStyle,
  serviceRequestStatusLabels,
} from "@/lib/serviceRequestStatus";

const emptyFilters = {
  search: "", status: "", categoryId: "", priority: "", district: "",
};

const fieldStyle = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-200";

function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1 text-sm font-medium text-slate-700">
    <span>{label}</span>
    {children}
  </label>;
}

export default function RequestsPage() {
  const user = useAuthStore((state) => state.user);
  const isManager = user?.role === "MANAGER";
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState<ServiceRequestQueueFilters>({ page: 1 });

  const { data, isPending, isError } = useQuery({
    queryKey: ["service-requests", user?.id, filters],
    queryFn: ({ signal }) => getServiceRequests(filters, signal),
    enabled: Boolean(user?.id),
  });
  const options = useQuery({
    queryKey: ["management-report-options", user?.id],
    queryFn: ({ signal }) => getReportOptions(signal),
    enabled: isManager,
  });

  const requests = data?.data ?? [];
  const meta = data?.meta;
  function setFilter(key: keyof typeof emptyFilters, value: string) {
    setDraft((previous) => ({ ...previous, [key]: value }));
  }

  return (
    <section className="animate-[fadeIn_0.6s_ease-out]">
      <div className="rounded-3xl border border-green-100 bg-gradient-to-r from-green-700 to-emerald-600 p-8 text-white shadow-xl shadow-green-900/10">
        <p className="text-sm font-medium text-green-100">
          Gestão de solicitações
        </p>

        <h1 className="mt-2 text-3xl font-bold md:text-5xl">Solicitações</h1>

        <p className="mt-3 max-w-2xl text-sm text-green-50 md:text-base">
          Gerencie as solicitações urbanas registradas pelos cidadãos.
        </p>
      </div>

      <form
        aria-label="Filtros de solicitações"
        className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          setFilters({ ...draft, page: 1 });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <FilterField label="Buscar">
            <input value={draft.search} maxLength={120} className={fieldStyle}
              onChange={(event) => setFilter("search", event.target.value)}
              placeholder="Descrição, rua ou bairro" />
          </FilterField>
          <FilterField label="Status">
            <select value={draft.status} className={fieldStyle}
              onChange={(event) => setFilter("status", event.target.value)}>
              <option value="">Todos os status</option>
              {isManager && <option value="PENDING">Pendentes (todos)</option>}
              {Object.entries(serviceRequestStatusLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </FilterField>
          {isManager && <>
            <FilterField label="Categoria">
              <select value={draft.categoryId} className={fieldStyle}
                onChange={(event) => setFilter("categoryId", event.target.value)}>
                <option value="">Todas as categorias</option>
                {options.data?.categories.map(({ id, name }) => (
                  <option key={id} value={id}>{name}</option>
                ))}
                <option value="OTHER">Sem categoria vinculada</option>
              </select>
            </FilterField>
            <FilterField label="Prioridade">
              <select value={draft.priority} className={fieldStyle}
                onChange={(event) => setFilter("priority", event.target.value)}>
                <option value="">Todas as prioridades</option>
                {Object.entries(serviceRequestPriorityLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </FilterField>
            <FilterField label="Bairro">
              <input value={draft.district} maxLength={120} className={fieldStyle}
                onChange={(event) => setFilter("district", event.target.value)}
                placeholder="Buscar pelo nome do bairro" />
            </FilterField>
          </>}
        </div>
        {isManager && options.isError && (
          <p role="status" className="text-sm text-red-600">Não foi possível carregar as categorias do município.</p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800">
            Aplicar filtros
          </button>
          <button type="button" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            onClick={() => {
              setDraft(emptyFilters);
              setFilters({ page: 1 });
            }}>
            Limpar filtros
          </button>
          {meta && <span role="status" className="text-sm text-slate-500">{meta.total} {meta.total === 1 ? "registro" : "registros"}</span>}
        </div>
      </form>

      {isPending && <p role="status" className="mt-4 text-sm text-slate-500">Carregando solicitações…</p>}
      {isError && <p role="alert" className="mt-4 text-sm text-red-600">Erro ao carregar solicitações.</p>}

      {meta && requests.length === 0 && (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            Nenhuma solicitação encontrada.
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Tente alterar os filtros ou buscar por outro termo.
          </p>
        </div>
      )}

      {requests.length > 0 && (
        <>
          <div className="mt-4 hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-medium">Categoria</th>
                    <th className="px-6 py-4 font-medium">Bairro</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 font-medium">Data</th>
                    <th className="px-6 py-4 font-medium">Ações</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {requests.map((request) => {
                    return (
                      <tr
                        key={request.id}
                        className="animate-[fadeIn_0.4s_ease-out] transition duration-200 hover:bg-slate-50"
                      >
                        <td className="px-6 py-4 font-medium text-slate-800">
                          {request.categoryName || "Sem categoria"}
                        </td>

                        <td className="px-6 py-4 text-slate-600">
                          {request.district}
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${getServiceRequestStatusStyle(
                              request.status,
                            )}`}
                          >
                            {getServiceRequestStatusLabel(request.status)}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-slate-600">
                          {new Date(request.createdAt).toLocaleDateString(
                            "pt-BR",
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <Link
                            href={`/dashboard/requests/${request.id}`}
                            className="inline-flex rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition duration-200 hover:-translate-y-0.5 hover:bg-slate-200"
                          >
                            Ver detalhes
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 space-y-4 md:hidden">
            {requests.map((request) => {
              return (
                <div
                  key={request.id}
                  className="animate-[fadeIn_0.4s_ease-out] rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {request.categoryName || "Sem categoria"}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {request.district} •{" "}
                        {new Date(request.createdAt).toLocaleDateString(
                          "pt-BR",
                        )}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getServiceRequestStatusStyle(
                        request.status,
                      )}`}
                    >
                      {getServiceRequestStatusLabel(request.status)}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm text-slate-600">
                    {request.description}
                  </p>

                  <Link
                    href={`/dashboard/requests/${request.id}`}
                    className="mt-4 flex w-full justify-center rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
                  >
                    Ver detalhes
                  </Link>
                </div>
              );
            })}
          </div>
        </>
      )}

      {meta && meta.totalPages > 1 && (
        <nav aria-label="Paginação das solicitações" className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <button type="button" disabled={meta.page <= 1}
            onClick={() => setFilters({ ...filters, page: meta.page - 1 })}
            className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-50">
            Anterior
          </button>
          <span>Página {meta.page} de {meta.totalPages}</span>
          <button type="button" disabled={meta.page >= meta.totalPages}
            onClick={() => setFilters({ ...filters, page: meta.page + 1 })}
            className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-50">
            Próxima
          </button>
        </nav>
      )}
    </section>
  );
}
