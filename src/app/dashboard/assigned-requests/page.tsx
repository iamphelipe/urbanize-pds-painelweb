"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { ConfirmModal } from "@/components/ConfirmModal";

import {
  getExecutorAssignedRequests,
  updateServiceRequestStatus,
} from "@/services/serviceRequestService";
import type { ServiceRequest } from "@/types/serviceRequest";

import {
  getServiceRequestStatusLabel,
  getServiceRequestStatusStyle,
} from "@/lib/serviceRequestStatus";

function getMainAction(request: ServiceRequest) {
  if (
    request.status === "TEAM_ASSIGNED" ||
    request.status === "ASSIGNED_TO_EXECUTOR"
  ) {
    return {
      label: "Iniciar serviço",
      status: "IN_PROGRESS",
      note: "Serviço iniciado pelo executor.",
    };
  }

  return null;
}

export default function AssignedRequestsPage() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);
  const [requestToConfirm, setRequestToConfirm] =
    useState<ServiceRequest | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["executor-assigned-requests", status, search],
    queryFn: () =>
      getExecutorAssignedRequests({
        page: 1,
        limit: 20,
        status: status || undefined,
        search: search || undefined,
      }),
  });

  async function handleQuickStatusUpdate(request: ServiceRequest) {
    const action = getMainAction(request);

    if (!action) return;

    setRequestToConfirm(request);
    return;
  }

  async function confirmStatusUpdate() {
    if (!requestToConfirm) return;

    const action = getMainAction(requestToConfirm);

    if (!action) return;

    try {
      setPendingRequestId(requestToConfirm.id);

      await updateServiceRequestStatus(requestToConfirm.id, {
        status: action.status,
        note: action.note,
      });

      setRequestToConfirm(null);

      await refetch();
    } finally {
      setPendingRequestId(null);
    }
  }

  const requests = data?.data ?? [];
  return (
    <>
      <main className="mx-auto max-w-5xl animate-[fadeIn_0.5s_ease-out]">
        <section className="rounded-2xl bg-gradient-to-r from-green-700 to-emerald-600 p-5 text-white shadow-lg shadow-green-900/10">
          <p className="text-sm font-medium text-green-100">
            Painel do executor
          </p>

          <h1 className="mt-1 text-2xl font-extrabold">Meus serviços</h1>

          <p className="mt-2 text-sm leading-6 text-green-50">
            Veja os serviços atribuídos a você e atualize o andamento de forma
            rápida pelo celular.
          </p>
        </section>

        <section className="mt-4 grid gap-3">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por rua, bairro ou descrição"
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base font-medium text-slate-700 outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-100"
          />

          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base font-medium text-slate-700 outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100"
          >
            <option value="">Todos os serviços</option>
            <option value="ASSIGNED_TO_EXECUTOR">Para iniciar</option>
            <option value="TEAM_ASSIGNED">Para iniciar - legado</option>
            <option value="IN_PROGRESS">Em andamento</option>
            <option value="WAITING_DEPARTMENT_VALIDATION">
              Aguardando validação
            </option>
            <option value="COMPLETED">Concluídos</option>
          </select>
        </section>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner label="Carregando solicitações" />
          </div>
        )}

        {isError && (
          <p className="mt-8 rounded-2xl bg-red-50 p-4 text-sm text-red-600">
            Erro ao carregar suas solicitações.
          </p>
        )}

        {!isLoading && !isError && requests.length === 0 && (
          <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-green-50 text-3xl">
              📭
            </div>

            <h2 className="mt-4 text-xl font-bold text-slate-800">
              Nenhuma solicitação encontrada
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Quando o Responsável da Secretaria atribuir uma solicitação a
              você, ela aparecerá aqui.
            </p>
          </section>
        )}

        <section className="mt-6 grid gap-4">
          {requests.map((request) => {
            const action = getMainAction(request);
            const isPending = pendingRequestId === request.id;

            return (
              <article
                key={request.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${getServiceRequestStatusStyle(
                      request.status,
                    )}`}
                  >
                    {getServiceRequestStatusLabel(request.status)}
                  </span>

                  <span className="text-xs font-medium text-slate-400">
                    {new Date(request.updatedAt).toLocaleDateString("pt-BR")}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-extrabold leading-tight text-slate-900">
                  {request.description}
                </h2>

                <p className="mt-2 text-sm font-semibold text-slate-700">
                  {request.street}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  {request.district} • {request.city.toUpperCase()}/
                  {request.state}
                </p>

                {request.complement && (
                  <p className="mt-1 text-sm text-slate-500">
                    {request.complement}
                  </p>
                )}

                <div className="mt-4 grid gap-2">
                  {action && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleQuickStatusUpdate(request)}
                      className="flex min-h-12 items-center justify-center rounded-xl bg-green-700 px-4 py-3 text-base font-bold text-white shadow-lg shadow-green-700/20 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {isPending ? (
                        <LoadingSpinner
                          size="sm"
                          tone="light"
                          label="Atualizando solicitação"
                        />
                      ) : (
                        action.label
                      )}
                    </button>
                  )}

                  {request.status === "IN_PROGRESS" && (
                    <Link
                      href={`/dashboard/assigned-requests/${request.id}`}
                      className="flex min-h-12 items-center justify-center rounded-xl bg-green-700 px-4 py-3 text-base font-bold text-white shadow-lg shadow-green-700/20 transition active:scale-[0.98]"
                    >
                      Concluir com foto
                    </Link>
                  )}

                  <Link
                    href={`/dashboard/assigned-requests/${request.id}`}
                    className="flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700 transition active:scale-[0.98]"
                  >
                    Ver detalhes
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      </main>

      <ConfirmModal
        open={!!requestToConfirm}
        title="Iniciar serviço?"
        description="Confirme que você vai iniciar o atendimento desta solicitação agora."
        confirmText="Sim, iniciar"
        cancelText="Cancelar"
        loading={pendingRequestId === requestToConfirm?.id}
        onConfirm={confirmStatusUpdate}
        onClose={() => setRequestToConfirm(null)}
      />
    </>
  );
}
