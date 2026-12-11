"use client";

import { AbuseReportCard } from "@/components/AbuseReportCard";

import { LoadingSpinner } from "@/components/LoadingSpinner";
import { ServiceRequestRoutesButton } from "@/components/ServiceRequestRoutesButton";
import { formatServiceRequestRouteAddress } from "@/lib/googleMapsRoutes";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image, { type ImageLoader } from "next/image";
import { ReturnToManagerCard } from "@/components/ReturnToManagerCard";
import Link from "next/link";
import { getAuthenticatedMediaUrl } from "@/lib/mediaUrl";
import {
  getServiceRequestById,
  getServiceRequestHistory,
  updateServiceRequestPriority,
  updateServiceRequestStatus,
  assignExecutorsToRequest,
} from "@/services/serviceRequestService";
import { useAuthStore } from "@/store/authStore";
import { useDashboardNoticeStore } from "@/store/dashboardNoticeStore";
import {
  getServiceRequestFallbackPath,
  isUnavailableServiceRequestError,
  shouldRetryServiceRequest,
  unavailableServiceRequestMessage,
} from "@/lib/serviceRequestAccess";
import { CompletionReviewActions } from "@/components/CompletionReviewActions";
import { DepartmentExecutionActions } from "@/components/DepartmentExecutionActions";
import { CompletionExecutionDetails } from "@/components/CompletionExecutionDetails";

import { listExecutors } from "@/services/executorService";
import { ForwardToDepartmentCard } from "@/components/ForwardToDepartmentCard";

import type {
  ServiceRequestCompletionStatus,
  ServiceRequestPriority,
  ServiceRequestStatus,
} from "@/types/serviceRequest";

import {
  getServiceRequestStatusLabel,
  getServiceRequestStatusStyle,
  serviceRequestStatusLabels,
  translateServiceRequestStatusText,
} from "@/lib/serviceRequestStatus";

const genericStatusTransitions: Partial<
  Record<ServiceRequestStatus, ServiceRequestStatus[]>
> = {
  RECEIVED: ["IN_ANALYSIS", "CANCELED"],
  IN_ANALYSIS: ["CANCELED"],
  TEAM_ASSIGNED: ["IN_PROGRESS", "CANCELED"],
  IN_PROGRESS: ["CANCELED"],
  RETURNED: ["IN_ANALYSIS", "CANCELED"],
};

const executorAssignableStatuses: ServiceRequestStatus[] = [
  "FORWARDED_TO_DEPARTMENT",
  "ASSIGNED_TO_EXECUTOR",
  "IN_PROGRESS",
];

const completionStatusLabels: Record<ServiceRequestCompletionStatus, string> = {
  PENDING: "Aguardando validação",
  APPROVED: "Aprovada",
  REJECTED: "Rejeitada",
};

const completionStatusStyles: Record<ServiceRequestCompletionStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  APPROVED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
};

const assignedByRoleLabels: Record<string, string> = {
  ADMIN: "Administrador",
  MANAGER: "Gestor municipal",
  DEPARTMENT_MANAGER: "Responsável da Secretaria",
  EXECUTOR: "Executor",
};

function getAssignedByRoleLabel(role: string) {
  return assignedByRoleLabels[role] ?? role;
}

const serviceRequestPriorities: ServiceRequestPriority[] = [
  "LOW",
  "NORMAL",
  "HIGH",
  "URGENT",
];

const serviceRequestPriorityLabels: Record<ServiceRequestPriority, string> = {
  LOW: "Baixa",
  NORMAL: "Normal",
  HIGH: "Alta",
  URGENT: "Urgente",
};

const serviceRequestPriorityStyles: Record<ServiceRequestPriority, string> = {
  LOW: "border border-slate-200 bg-slate-100 text-slate-700",
  NORMAL: "border border-blue-200 bg-blue-50 text-blue-700",
  HIGH: "border border-amber-200 bg-amber-50 text-amber-700",
  URGENT: "border border-red-200 bg-red-50 text-red-700",
};

const apiImageLoader: ImageLoader = ({ src }) => src;

interface RequestDetailsPageProps {
  params: Promise<{
    id: string;
  }>;
}

function formatStatusMessage(message?: string) {
  if (!message) {
    return "Não foi possível atualizar o status.";
  }

  return translateServiceRequestStatusText(message);
}

function formatHistoryDescription(description?: string) {
  if (!description) {
    return "Status atualizado";
  }

  return translateServiceRequestStatusText(description)
    .replaceAll("PENDING", "Pendente")
    .replaceAll("APPROVED", "Aprovada")
    .replaceAll("REJECTED", "Rejeitada")
    .replaceAll("RESOLVED", "Resolvida")
    .replaceAll("LOW", "Baixa")
    .replaceAll("NORMAL", "Normal")
    .replaceAll("HIGH", "Alta")
    .replaceAll("URGENT", "Urgente");
}

export default function RequestDetailsPage({
  params,
}: RequestDetailsPageProps) {
  const { id } = use(params);
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const userRole = user?.role;
  const setNotice = useDashboardNoticeStore((state) => state.setNotice);
  const authScope = [user?.id, userRole, user?.municipalityId, user?.departmentId];

  const {
    data: request,
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["service-request", id, ...authScope],
    queryFn: () => getServiceRequestById(id),
    enabled: Boolean(user),
    retry: shouldRetryServiceRequest,
  });

  const isUnavailable = isError && isUnavailableServiceRequestError(error);

  useEffect(() => {
    if (!isUnavailable || !user?.id) return;

    const destination = getServiceRequestFallbackPath(userRole);
    setNotice({
      message: unavailableServiceRequestMessage,
      destination,
      userId: user.id,
    });
    router.replace(destination);
  }, [isUnavailable, router, setNotice, user?.id, userRole]);

  const { data: history } = useQuery({
    queryKey: ["service-request-history", id, ...authScope],
    queryFn: () => getServiceRequestHistory(id),
    enabled: Boolean(user && request) && !isError,
    retry: shouldRetryServiceRequest,
  });

  const { data: executorsResponse } = useQuery({
    queryKey: ["executors", "assign-select"],
    queryFn: () =>
      listExecutors({
        page: 1,
        limit: 100,
        isActive: true,
      }),
    enabled: userRole === "DEPARTMENT_MANAGER",
  });

  const [newStatus, setNewStatus] = useState("");
  const [newPriority, setNewPriority] = useState<ServiceRequestPriority | "">(
    "",
  );
  const [note, setNote] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedExecutorIds, setSelectedExecutorIds] = useState<
    string[] | null
  >(null);

  const assignedExecutorIds =
    request?.executors?.map((item) => item.executorId) ?? [];

  const currentSelectedExecutorIds = selectedExecutorIds ?? assignedExecutorIds;

  const queryClient = useQueryClient();

  const updateStatusMutation = useMutation({
    mutationFn: () =>
      updateServiceRequestStatus(id, {
        status: newStatus,
        note: note || undefined,
      }),

    onSuccess: () => {
      setSuccessMessage("Status atualizado com sucesso.");
      setNewStatus("");
      setNote("");

      queryClient.invalidateQueries({ queryKey: ["service-request", id] });
      queryClient.invalidateQueries({
        queryKey: ["service-request-history", id],
      });
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });

      setTimeout(() => {
        setSuccessMessage("");
      }, 3000);
    },
  });

  const updatePriorityMutation = useMutation({
    mutationFn: (priority: ServiceRequestPriority) =>
      updateServiceRequestPriority(id, { priority }),

    onSuccess: () => {
      setSuccessMessage("Prioridade atualizada com sucesso.");
      setNewPriority("");

      queryClient.invalidateQueries({ queryKey: ["service-request", id] });
      queryClient.invalidateQueries({
        queryKey: ["service-request-history", id],
      });
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });

      setTimeout(() => {
        setSuccessMessage("");
      }, 3000);
    },
  });

  const assignExecutorMutation = useMutation({
    mutationFn: () => assignExecutorsToRequest(id, currentSelectedExecutorIds),

    onSuccess: () => {
      setSuccessMessage("Executores atribuídos com sucesso.");

      queryClient.invalidateQueries({ queryKey: ["service-request", id] });
      queryClient.invalidateQueries({
        queryKey: ["service-request-history", id],
      });
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });

      setTimeout(() => {
        setSuccessMessage("");
      }, 3000);
    },
  });

  const availableStatusTransitions = request
    ? (genericStatusTransitions[request.status] ?? [])
    : [];

  const canManageExecutors =
    userRole === "DEPARTMENT_MANAGER" &&
    request !== undefined &&
    executorAssignableStatuses.includes(request.status);

  const canUpdateStatus =
    (userRole === "ADMIN" || userRole === "MANAGER") &&
    availableStatusTransitions.length > 0;

  const isClosed =
    request?.status === "COMPLETED" || request?.status === "CANCELED";

  const currentPriority: ServiceRequestPriority = request?.priority ?? "NORMAL";

  const canUpdatePriority =
    userRole === "MANAGER" && request !== undefined && !isClosed;

  const completionStatus =
    request?.completion?.status ??
    (request?.status === "COMPLETED" ? "APPROVED" : "PENDING");

  function getInitials(name: string) {
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  if (isLoading || !user || isUnavailable) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-green-200 border-t-green-700" />
      </div>
    );
  }

  if (isError || !request) {
    return (
      <div role="alert" className="rounded-2xl bg-red-50 p-6 text-sm font-medium text-red-600">
        <p>Erro ao carregar detalhes da solicitação. Tente novamente.</p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="rounded-xl bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-60"
          >
            {isFetching ? "Carregando..." : "Tentar novamente"}
          </button>
          <Link href={getServiceRequestFallbackPath(userRole)} className="underline">
            Voltar ao painel
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section className="animate-[fadeIn_0.6s_ease-out]">
      <Link
        href="/dashboard/requests"
        className="mb-6 inline-flex text-sm font-medium text-slate-600 transition hover:text-green-700"
      >
        ← Voltar para solicitações
      </Link>
      <div className="rounded-3xl border border-green-100 bg-gradient-to-r from-green-700 to-emerald-600 p-8 text-white shadow-xl shadow-green-900/10">
        <p className="text-sm font-medium text-green-100">
          Gestão de solicitações
        </p>

        <h1 className="mt-2 text-3xl font-bold md:text-5xl">
          Detalhes da solicitação
        </h1>

        <p className="mt-3 max-w-3xl text-sm text-green-50 md:text-base">
          Visualize as informações completas da solicitação, acompanhe
          responsáveis e gerencie o andamento.
        </p>
      </div>

      {(userRole === "MANAGER" || userRole === "DEPARTMENT_MANAGER") && (
        <AbuseReportCard key={request.id} requestId={request.id} />
      )}

      {successMessage && (
        <div className="mt-4 animate-[fadeIn_0.3s_ease-out] rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
          {successMessage}
        </div>
      )}

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${getServiceRequestStatusStyle(
              request.status,
            )}`}
          >
            {getServiceRequestStatusLabel(request.status)}
          </span>

          <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
            {request.categoryName || "Sem categoria"}
          </span>

          <span
            className={[
              "rounded-full px-3 py-1 text-xs font-semibold",
              serviceRequestPriorityStyles[currentPriority],
            ].join(" ")}
          >
            Prioridade: {serviceRequestPriorityLabels[currentPriority]}
          </span>
        </div>

        <p className="text-sm text-slate-500">Descrição</p>
        <p className="mt-1 font-medium text-slate-800">{request.description}</p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-sm text-slate-500">Bairro</p>
            <p className="mt-1 font-medium text-slate-800">
              {request.district}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Rua</p>
            <p className="mt-1 font-medium text-slate-800">{request.street}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Cidade</p>
            <p className="mt-1 font-medium text-slate-800">{request.city}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Estado</p>
            <p className="mt-1 font-medium text-slate-800">{request.state}</p>
          </div>
        </div>

        <div className="mt-5">
          <ServiceRequestRoutesButton
            latitude={request.latitude}
            longitude={request.longitude}
            destinationAddress={formatServiceRequestRouteAddress(request)}
          />
        </div>

        {canUpdatePriority && (
          <div className="mt-6 overflow-hidden rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-6 dark:bg-slate-900 dark:bg-none shadow-md shadow-amber-900/5 ring-1 ring-amber-100">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
                  Triagem do gestor
                </p>

                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  Prioridade de atendimento
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  Classifique a urgência para orientar a ordem de atendimento da
                  prefeitura.
                </p>
              </div>

              <span
                className={[
                  "w-fit rounded-full px-4 py-2 text-sm font-bold shadow-sm",
                  serviceRequestPriorityStyles[currentPriority],
                ].join(" ")}
              >
                Atual: {serviceRequestPriorityLabels[currentPriority]}
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="service-request-priority"
                  className="text-sm font-medium text-slate-600"
                >
                  Nova prioridade
                </label>

                <select
                  id="service-request-priority"
                  value={newPriority}
                  onChange={(event) =>
                    setNewPriority(
                      event.target.value as ServiceRequestPriority | "",
                    )
                  }
                  disabled={updatePriorityMutation.isPending}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value="">Selecione uma nova prioridade</option>

                  {serviceRequestPriorities
                    .filter((priority) => priority !== currentPriority)
                    .map((priority) => (
                      <option key={priority} value={priority}>
                        {serviceRequestPriorityLabels[priority]}
                      </option>
                    ))}
                </select>
              </div>

              <button
                type="button"
                disabled={!newPriority || updatePriorityMutation.isPending}
                onClick={() => {
                  if (newPriority) {
                    updatePriorityMutation.mutate(newPriority);
                  }
                }}
                className="rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {updatePriorityMutation.isPending ? (
                  <LoadingSpinner
                    size="sm"
                    tone="light"
                    label="Atualizando prioridade"
                  />
                ) : (
                  "Atualizar prioridade"
                )}
              </button>
            </div>

            {updatePriorityMutation.isError && (
              <p className="mt-3 text-sm font-medium text-red-600">
                {updatePriorityMutation.error.message}
              </p>
            )}
          </div>
        )}

        <ForwardToDepartmentCard request={request} />

        <ReturnToManagerCard request={request} />

        {request.executors && request.executors.length > 0 && (
          <div className="mt-6 overflow-hidden rounded-3xl border border-emerald-100 bg-gradient-to-br from-white via-emerald-50/40 to-indigo-50 p-6 dark:bg-slate-900 dark:bg-none shadow-sm animate-[fadeIn_0.5s_ease-out]">
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-2xl">
                  👥
                </div>

                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Executores responsáveis
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Profissionais designados para executar esta solicitação.
                  </p>
                </div>
              </div>

              <span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
                ✓ {request.executors.length} executor(es) atribuído(s)
              </span>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {request.executors.map((item, index) => (
                <div
                  key={item.id}
                  className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl"
                  style={{ animationDelay: `${index * 120}ms` }}
                >
                  <div className="absolute left-0 top-0 h-full w-1 bg-emerald-600" />

                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 text-xl font-bold text-emerald-700">
                        {getInitials(item.executor.name)}
                        <span className="absolute -bottom-1 -right-1 rounded-full bg-emerald-600 px-1.5 py-0.5 text-xs text-white">
                          ✓
                        </span>
                      </div>

                      <div>
                        <p className="text-lg font-bold text-slate-900">
                          {item.executor.name}
                        </p>

                        <span className="mt-1 inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          Executor
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-emerald-700">
                      👤
                    </div>
                  </div>

                  <div className="mt-6 grid gap-3 border-b border-slate-100 pb-5 md:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        E-mail
                      </p>
                      <p className="mt-1 break-all text-sm font-medium text-slate-700">
                        ✉️ {item.executor.email}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Telefone
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-700">
                        📞 {item.executor.phone || "-"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Atribuído por
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-800">
                        {item.assignedBy.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {getAssignedByRoleLabel(item.assignedBy.role)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Atribuído em
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-800">
                        📅 {new Date(item.createdAt).toLocaleString("pt-BR")}
                      </p>
                    </div>
                  </div>

                  <div className="pointer-events-none absolute bottom-0 left-0 h-12 w-full bg-gradient-to-r from-emerald-100/60 via-transparent to-emerald-100/60 opacity-0 transition duration-300 group-hover:opacity-100" />
                </div>
              ))}
            </div>
          </div>
        )}

        {request.completion && (
          <div className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-slate-50/40 to-white p-6 dark:bg-slate-900 dark:bg-none shadow-sm">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Comprovação da conclusão
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Comprovação enviada em{" "}
                  {new Date(request.completion.createdAt).toLocaleString(
                    "pt-BR",
                  )}
                </p>
              </div>

              <span
                className={`w-fit rounded-full border px-4 py-2 text-sm font-semibold ${
                  completionStatusStyles[completionStatus]
                }`}
              >
                {completionStatusLabels[completionStatus]}
              </span>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {request.completion.executor && (request.completion.origin ?? "EXECUTOR") === "EXECUTOR" && (
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Executor responsável
                  </p>

                  <p className="mt-1 text-sm font-bold text-slate-800">
                    {request.completion.executor.name}
                  </p>

                  {request.completion.executor.email && (
                    <p className="mt-1 break-all text-sm text-slate-500">
                      ✉️ {request.completion.executor.email}
                    </p>
                  )}

                  {request.completion.executor.phone && (
                    <p className="mt-1 text-sm text-slate-500">
                      📞 {request.completion.executor.phone}
                    </p>
                  )}
                </div>
              )}

              {request.completion.note && (
                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Observação da conclusão
                  </p>

                  <p className="mt-2 text-sm leading-6 text-emerald-700">
                    {request.completion.note}
                  </p>
                </div>
              )}
            </div>

            <CompletionExecutionDetails completion={request.completion} />

            {request.completion.rejectionReason && (
              <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                  Motivo da rejeição
                </p>

                <p className="mt-2 text-sm leading-6 text-red-700">
                  {request.completion.rejectionReason}
                </p>
              </div>
            )}

            {request.completion.reviewedBy && request.completion.reviewedAt && (
              <div className="mt-4 grid gap-4 rounded-2xl bg-slate-50 p-4 md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Revisada por
                  </p>

                  <p className="mt-1 text-sm font-bold text-slate-800">
                    {request.completion.reviewedBy.name}
                  </p>

                  <p className="text-xs text-slate-500">
                    {getAssignedByRoleLabel(request.completion.reviewedBy.role)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Revisada em
                  </p>

                  <p className="mt-1 text-sm font-bold text-slate-800">
                    {new Date(request.completion.reviewedAt).toLocaleString(
                      "pt-BR",
                    )}
                  </p>
                </div>
              </div>
            )}

            {request.completion.images &&
              request.completion.images.length > 0 && (
                <div className="mt-4">
                  <p className="mb-3 text-sm font-bold text-slate-800">
                    Fotos da conclusão
                  </p>

                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
                    {request.completion.images.map((image, index) => {
                      const imageSrc = getAuthenticatedMediaUrl(image.imageUrl);

                      if (!imageSrc) return null;

                      return (
                        <a
                          key={image.id}
                          href={imageSrc}
                          target="_blank"
                          rel="noreferrer"
                          className="group w-full flex-none overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 transition hover:scale-[1.02] sm:w-28 md:w-32 lg:w-36"
                          title={`Abrir foto ${index + 1}`}
                        >
                          <span className="relative block h-52 w-full sm:h-20 md:h-24 lg:h-24">
                            <Image
                              loader={apiImageLoader}
                              unoptimized
                              src={imageSrc}
                              alt={`Foto ${index + 1} da conclusão do serviço`}
                              fill
                              sizes="(min-width: 1024px) 9rem, (min-width: 768px) 8rem, (min-width: 640px) 7rem, 100vw"
                              className="object-cover"
                            />
                          </span>

                          <div className="bg-white px-2 py-1 text-center text-xs font-bold text-slate-500">
                            Foto {index + 1}
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
          </div>
        )}

        <CompletionReviewActions request={request} />
        <DepartmentExecutionActions request={request} />

        {canManageExecutors && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-800">
                  Atribuir executores
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Selecione um ou mais executores responsáveis por esta
                  solicitação.
                </p>
              </div>

              <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                {currentSelectedExecutorIds.length} selecionado(s)
              </span>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {executorsResponse?.data?.map((executor) => {
                const checked = currentSelectedExecutorIds.includes(
                  executor.id,
                );

                return (
                  <label
                    key={executor.id}
                    className={`cursor-pointer rounded-2xl border p-4 transition ${
                      checked
                        ? "border-green-500 bg-green-50 shadow-sm"
                        : "border-slate-200 bg-white hover:border-green-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => {
                          if (event.target.checked) {
                            setSelectedExecutorIds((current) => {
                              const baseSelection =
                                current ?? currentSelectedExecutorIds;

                              return [...baseSelection, executor.id];
                            });
                          } else {
                            setSelectedExecutorIds((current) => {
                              const baseSelection =
                                current ?? currentSelectedExecutorIds;

                              return baseSelection.filter(
                                (id) => id !== executor.id,
                              );
                            });
                          }
                        }}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-green-700 focus:ring-green-600"
                      />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {executor.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {executor.email}
                        </p>
                        <p className="mt-1 text-xs font-medium text-green-700">
                          Executor ativo
                        </p>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            <button
              disabled={
                currentSelectedExecutorIds.length === 0 ||
                assignExecutorMutation.isPending
              }
              onClick={() => assignExecutorMutation.mutate()}
              className="mt-4 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {assignExecutorMutation.isPending
                ? "Atribuindo..."
                : "Salvar executores"}
            </button>

            {assignExecutorMutation.isError && (
              <p className="mt-3 text-sm font-medium text-red-600">
                {assignExecutorMutation.error.message}
              </p>
            )}
          </div>
        )}

        {request.citizen && (
          <div className="mt-6 rounded-2xl bg-slate-50 p-4">
            <h2 className="text-sm font-semibold text-slate-800">
              Cidadão responsável
            </h2>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-sm text-slate-500">Nome</p>
                <p className="mt-1 font-medium text-slate-800">
                  {request.citizen.name}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">E-mail</p>
                <p className="mt-1 font-medium text-slate-800">
                  {request.citizen.email}
                </p>
              </div>
            </div>
          </div>
        )}

        {request.images && request.images.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-slate-800">
              Imagens anexadas
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {request.images.map((image: { id: string; imageUrl: string }) => {
                const imageSrc = getAuthenticatedMediaUrl(image.imageUrl);

                if (!imageSrc) return null;

                return (
                  <a
                    key={image.id}
                    href={imageSrc}
                    target="_blank"
                    rel="noreferrer"
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
                  >
                    <span className="relative block h-48 w-full">
                      <Image
                        loader={apiImageLoader}
                        unoptimized
                        src={imageSrc}
                        alt="Imagem da solicitação"
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover transition duration-300 group-hover:scale-105"
                      />
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {canUpdateStatus && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800">Atualizar status</h2>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-600">
                Novo status
              </label>

              <p className="mt-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                A conclusão do serviço deve ser feita pelo executor atribuído,
                com fotos opcionais para complementar o registro.
              </p>

              <select
                value={newStatus}
                onChange={(event) => setNewStatus(event.target.value)}
                disabled={updateStatusMutation.isPending}
                className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">Selecione um status</option>

                {availableStatusTransitions.map((availableStatus) => (
                  <option key={availableStatus} value={availableStatus}>
                    {serviceRequestStatusLabels[availableStatus]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-600">
                Observação
              </label>

              <input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Ex: equipe encaminhada ao local"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
              />
            </div>
          </div>

          <button
            disabled={!newStatus || updateStatusMutation.isPending}
            onClick={() => updateStatusMutation.mutate()}
            className="mt-4 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {updateStatusMutation.isPending ? (
              <LoadingSpinner
                size="sm"
                tone="light"
                label="Atualizando status"
              />
            ) : (
              "Atualizar status"
            )}
          </button>

          {updateStatusMutation.isError && (
            <p className="mt-3 text-sm font-medium text-red-600">
              {formatStatusMessage(updateStatusMutation.error.message)}
            </p>
          )}
        </div>
      )}

      {isClosed && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800">
            Solicitação encerrada
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Esta solicitação está{" "}
            {request.status === "COMPLETED" ? "concluída" : "cancelada"}. Por
            isso, não é possível alterar status ou modificar responsáveis.
          </p>
        </div>
      )}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-800">
          Histórico da solicitação
        </h2>

        <div className="mt-6 space-y-4">
          {history?.map((item) => (
            <div key={item.id} className="flex gap-4">
              <div className="mt-1 h-3 w-3 rounded-full bg-green-600" />

              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {formatHistoryDescription(item.description)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {new Date(item.createdAt).toLocaleString("pt-BR")}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Responsável: {item.changedBy?.name || "Não informado (registro automático ou antigo)"}
                </p>

                {item.note &&
                  formatHistoryDescription(item.note) !==
                    formatHistoryDescription(item.description) && (
                    <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
                      {formatHistoryDescription(item.note)}
                    </p>
                  )}
              </div>
            </div>
          ))}

          {(!history || history.length === 0) && (
            <p className="text-sm text-slate-500">
              Nenhum histórico encontrado para esta solicitação.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
