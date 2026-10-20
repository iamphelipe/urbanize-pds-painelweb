"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { getServiceRequests } from "@/services/serviceRequestService";

import {
  getServiceRequestStatusLabel,
  getServiceRequestStatusStyle,
  serviceRequestStatusLabels,
} from "@/lib/serviceRequestStatus";

export default function RequestsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["service-requests"],
    queryFn: getServiceRequests,
  });

  const requests = data?.data ?? [];

  const filteredRequests = requests.filter((request) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      request.description?.toLowerCase().includes(searchText) ||
      request.district?.toLowerCase().includes(searchText) ||
      request.street?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "ALL" || request.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-green-200 border-t-green-700" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl bg-red-50 p-6 text-sm font-medium text-red-600">
        Erro ao carregar solicitações.
      </div>
    );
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

      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por descrição, bairro ou rua..."
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 md:max-w-md"
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 sm:w-auto"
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

          <span className="whitespace-nowrap text-sm text-slate-500">
            {filteredRequests.length} registros
          </span>
        </div>
      </div>

      {filteredRequests.length === 0 && (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            Nenhuma solicitação encontrada.
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Tente alterar os filtros ou buscar por outro termo.
          </p>
        </div>
      )}

      {filteredRequests.length > 0 && (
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
                  {filteredRequests.map((request) => {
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
            {filteredRequests.map((request) => {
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
    </section>
  );
}
