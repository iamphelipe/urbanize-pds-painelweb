"use client";
import { useExecutorCompletionQueue } from "@/components/ExecutorCompletionQueueProvider";
import { CompletionAlreadyQueuedError } from "@/lib/executorCompletionQueue";
import { CompletionExecutionDetails } from "@/components/CompletionExecutionDetails";

import { LoadingSpinner } from "@/components/LoadingSpinner";
import { ServiceRequestRoutesButton } from "@/components/ServiceRequestRoutesButton";

import {
  ChangeEvent,
  use,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image, { type ImageLoader } from "next/image";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ConfirmModal } from "@/components/ConfirmModal";
import { getAuthenticatedMediaUrl } from "@/lib/mediaUrl";
import { serviceRequestPriorityLabels } from "@/lib/serviceRequestMap";
import {
  getServiceRequestStatusLabel,
  getServiceRequestStatusStyle,
  translateServiceRequestStatusText,
} from "@/lib/serviceRequestStatus";

import type { ServiceRequestCompletionStatus } from "@/types/serviceRequest";

import {
  getServiceRequestById,
  getServiceRequestHistory,
  updateServiceRequestStatus,
} from "@/services/serviceRequestService";

const apiImageLoader: ImageLoader = ({ src }) => src;

const completionStatusLabels: Record<ServiceRequestCompletionStatus, string> = {
  PENDING: "Aguardando validação",
  APPROVED: "Aprovada",
  REJECTED: "Rejeitada",
};

const completionStatusStyles: Record<ServiceRequestCompletionStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  APPROVED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
};

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

function isMobileDeviceSnapshot() {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }

  return (
    /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent) ||
    window.matchMedia("(pointer: coarse)").matches
  );
}

function subscribeToMobileDeviceChanges(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const mediaQuery = window.matchMedia("(pointer: coarse)");

  mediaQuery.addEventListener("change", onStoreChange);

  return () => {
    mediaQuery.removeEventListener("change", onStoreChange);
  };
}

function getExecutorAction(status: string) {
  if (status === "TEAM_ASSIGNED" || status === "ASSIGNED_TO_EXECUTOR") {
    return {
      label: "Iniciar serviço",
      nextStatus: "IN_PROGRESS",
      note: "Serviço iniciado pelo executor.",
    };
  }

  if (status === "IN_PROGRESS") {
    return {
      label: "Concluir serviço",
      nextStatus: "COMPLETED",
      note: "Serviço concluído pelo executor.",
    };
  }

  return null;
}

function formatHistoryText(text?: string) {
  if (!text) return "Atualização registrada";

  return translateServiceRequestStatusText(text)
    .replaceAll("PENDING", "Pendente")
    .replaceAll("APPROVED", "Aprovada")
    .replaceAll("REJECTED", "Rejeitada")
    .replaceAll("RESOLVED", "Resolvida")
    .replaceAll("LOW", "Baixa")
    .replaceAll("NORMAL", "Normal")
    .replaceAll("HIGH", "Alta")
    .replaceAll("URGENT", "Urgente");
}

export default function AssignedRequestDetailsPage({ params }: PageProps) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const completionQueue = useExecutorCompletionQueue();
  const savedCompletion = completionQueue?.entries.find((entry) => entry.requestId === id);
  const [editingSaved, setEditingSaved] = useState(false);
  const canFillCompletion = !savedCompletion || (editingSaved && Boolean(savedCompletion.blockedReason));

  const [successMessage, setSuccessMessage] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [completionPhotos, setCompletionPhotos] = useState<File[]>([]);
  const [completionNote, setCompletionNote] = useState("");
  const [completionError, setCompletionError] = useState("");

  const isMobileDevice = useSyncExternalStore(
    subscribeToMobileDeviceChanges,
    isMobileDeviceSnapshot,
    () => false,
  );

  const {
    data: request,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["executor-service-request", id],
    queryFn: () => getServiceRequestById(id),
  });

  const { data: history } = useQuery({
    queryKey: ["executor-service-request-history", id],
    queryFn: () => getServiceRequestHistory(id),
  });

  function handleAddCompletionPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    setCompletionError("");

    setCompletionPhotos((currentPhotos) => {
      if (currentPhotos.length >= 5) {
        setCompletionError("Você pode adicionar no máximo 5 fotos.");
        return currentPhotos;
      }

      return [...currentPhotos, file];
    });
  }

  function handleRemoveCompletionPhoto(indexToRemove: number) {
    setCompletionPhotos((currentPhotos) =>
      currentPhotos.filter((_, index) => index !== indexToRemove),
    );
  }

  const statusMutation = useMutation({
    mutationFn: async () => {
      if (!request) return;

      const action = getExecutorAction(request.status);

      if (!action || action.nextStatus !== "IN_PROGRESS") return;

      return updateServiceRequestStatus(id, {
        status: action.nextStatus,
        note: action.note,
      });
    },

    onSuccess: () => {
      setSuccessMessage("Status atualizado com sucesso.");
      setShowConfirmModal(false);

      queryClient.invalidateQueries({
        queryKey: ["executor-service-request", id],
      });

      queryClient.invalidateQueries({
        queryKey: ["executor-service-request-history", id],
      });

      queryClient.invalidateQueries({
        queryKey: ["executor-assigned-requests"],
      });

      queryClient.invalidateQueries({
        queryKey: ["dashboard-stats"],
      });

      setTimeout(() => setSuccessMessage(""), 3000);
    },
  });

  const completeMutation = useMutation({
    networkMode: "always",
    mutationFn: async () => {
      setCompletionError("");

      if (!request || !completionQueue) {
        throw new Error("Não foi possível identificar o executor para salvar a conclusão.");
      }
      if (completionPhotos.length > 5) {
        throw new Error("Você pode enviar no máximo 5 fotos.");
      }

      await completionQueue.enqueue({
        requestId: id,
        requestUpdatedAt: request.updatedAt,
        photos: completionPhotos,
        note: completionNote,
      });
    },
    onSuccess: () => {
      setCompletionPhotos([]);
      setCompletionNote("");
      setEditingSaved(false);
    },
    onError: (error) => {
      setCompletionError(error instanceof CompletionAlreadyQueuedError
        ? error.message
        : "Não foi possível salvar a conclusão neste navegador. Seus dados continuam nesta tela.");
    },
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-green-200 border-t-green-700" />
      </div>
    );
  }

  if (isError || !request) {
    return (
      <div className="rounded-3xl bg-red-50 p-6 text-sm font-semibold text-red-600">
        Erro ao carregar detalhes da solicitação.
      </div>
    );
  }

  const action = getExecutorAction(request.status);

  const completionStatus =
    request.completion?.status ??
    (request.status === "COMPLETED" ? "APPROVED" : "PENDING");

  return (
    <main className="mx-auto max-w-4xl animate-[fadeIn_0.5s_ease-out] pb-6">
      <Link
        href="/dashboard/assigned-requests"
        className="mb-5 inline-flex text-sm font-bold text-slate-600 hover:text-green-700"
      >
        ← Voltar
      </Link>

      <section className="rounded-3xl bg-gradient-to-r from-green-700 to-emerald-600 p-6 text-white shadow-xl shadow-green-900/10">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getServiceRequestStatusStyle(
              request.status,
            )}`}
          >
            {getServiceRequestStatusLabel(request.status)}
          </span>

          <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white ring-1 ring-white/30">
            Prioridade: {serviceRequestPriorityLabels[request.priority ?? "NORMAL"]}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-bold leading-tight">
          {request.description}
        </h1>

        <p className="mt-3 text-sm text-green-50">
          {request.categoryName || "Sem categoria"}
        </p>
      </section>

      {successMessage && (
        <div className="mt-4 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-bold text-green-700">
          {successMessage}
        </div>
      )}

      {statusMutation.isError && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
          {statusMutation.error.message}
        </div>
      )}

      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Local do serviço</h2>
        <p className="mt-1 text-sm text-slate-500">Endereço da solicitação (destino da rota).</p>

        <div className="mt-4 rounded-2xl bg-slate-50 p-4">
          <p className="text-base font-bold text-slate-800">{request.street}</p>

          <p className="mt-1 text-sm text-slate-500">
            {request.district} • {request.city.toUpperCase()}/{request.state}
          </p>

          {request.complement && (
            <p className="mt-2 text-sm text-slate-500">{request.complement}</p>
          )}

          {request.zipCode && (
            <p className="mt-2 text-sm text-slate-500">
              CEP: {request.zipCode}
            </p>
          )}

          <div className="mt-4">
            <ServiceRequestRoutesButton
              latitude={request.latitude}
              longitude={request.longitude}
              destinationAddress={[request.street, request.district, `${request.city}/${request.state}`].filter(Boolean).join(", ")}
            />
          </div>
        </div>
      </section>

      {request.images && request.images.length > 0 && (
        <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Fotos</h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {request.images.map((image) => {
              const imageSrc = getAuthenticatedMediaUrl(image.imageUrl);

              if (!imageSrc) return null;

              return (
                <a
                  key={image.id}
                  href={imageSrc}
                  target="_blank"
                  rel="noreferrer"
                  className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-50"
                >
                  <span className="relative block h-56 w-full">
                    <Image
                      loader={apiImageLoader}
                      unoptimized
                      src={imageSrc}
                      alt="Imagem da solicitação"
                      fill
                      sizes="(min-width: 640px) 50vw, 100vw"
                      className="object-cover"
                    />
                  </span>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {request.completion && (
        <section className="mt-5 rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Comprovação da conclusão
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Comprovação enviada em{" "}
                {new Date(request.completion.createdAt).toLocaleString("pt-BR")}
              </p>
            </div>

            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                completionStatusStyles[completionStatus]
              }`}
            >
              {completionStatusLabels[completionStatus]}
            </span>
          </div>

          <CompletionExecutionDetails completion={request.completion} />
          {request.completion.executor && (request.completion.origin ?? "EXECUTOR") === "EXECUTOR" && (
            <div className="mt-4 rounded-2xl bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-800">
                Executor responsável
              </p>

              <p className="mt-1 text-sm text-slate-500">
                {request.completion.executor.name}
              </p>
            </div>
          )}

          {request.completion.note && (
            <div className="mt-4 rounded-2xl bg-emerald-50 p-4">
              <p className="text-lg font-bold text-emerald-700">
                Observação da conclusão
              </p>

              <p className="mt-1 text-sm leading-6 text-emerald-700">
                {request.completion.note}
              </p>
            </div>
          )}

          {request.completion.rejectionReason && (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-bold text-red-700">
                Motivo da rejeição
              </p>

              <p className="mt-1 text-sm leading-6 text-red-700">
                {request.completion.rejectionReason}
              </p>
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
        </section>
      )}

      {request.citizen && (
        <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Cidadão</h2>

          <div className="mt-4 rounded-2xl bg-slate-50 p-4">
            <p className="font-bold text-slate-800">{request.citizen.name}</p>
            <p className="mt-1 break-all text-sm text-slate-500">
              {request.citizen.email}
            </p>
          </div>
        </section>
      )}

      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Histórico</h2>

        <div className="mt-5 space-y-4">
          {history?.map((item) => (
            <div key={item.id} className="flex gap-3">
              <div className="mt-1 h-3 w-3 shrink-0 rounded-full bg-green-600" />

              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800">
                  {formatHistoryText(item.description)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {new Date(item.createdAt).toLocaleString("pt-BR")}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Responsável: {item.changedBy?.name || "Não informado (registro automático ou antigo)"}
                </p>

                {item.note &&
                  formatHistoryText(item.note) !==
                    formatHistoryText(item.description) && (
                    <p className="mt-2 rounded-2xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
                      {formatHistoryText(item.note)}
                    </p>
                  )}
              </div>
            </div>
          ))}

          {(!history || history.length === 0) && (
            <p className="text-sm text-slate-500">
              Nenhum histórico encontrado.
            </p>
          )}
        </div>
      </section>

      {action && (
        <section className="mt-5 rounded-3xl border border-green-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Ação do serviço</h2>

          {action.nextStatus === "IN_PROGRESS" && (
            <>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Inicie o serviço quando estiver no local e pronto para executar.
              </p>

              <button
                type="button"
                disabled={statusMutation.isPending}
                onClick={() => setShowConfirmModal(true)}
                className="mt-4 flex min-h-14 w-full items-center justify-center rounded-2xl bg-green-700 px-5 py-4 text-base font-bold text-white shadow-lg shadow-green-700/20 transition active:scale-[0.98] hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {statusMutation.isPending ? (
                  <LoadingSpinner
                    size="sm"
                    tone="light"
                    label="Iniciando serviço"
                  />
                ) : (
                  "Iniciar serviço"
                )}
              </button>
            </>
          )}

          {action.nextStatus === "COMPLETED" && savedCompletion && !canFillCompletion && (
            <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
              {savedCompletion.blockedReason
                ? `O envio está salvo neste dispositivo, mas não foi aceito: ${savedCompletion.blockedReason}`
                : "A conclusão está salva neste dispositivo. A solicitação será atualizada após a confirmação do servidor."}
              {savedCompletion.blockedReason && (
                <button
                  type="button"
                  className="mt-2 block font-semibold underline"
                  onClick={() => {
                    setCompletionNote(savedCompletion.note);
                    setCompletionPhotos(savedCompletion.photos);
                    setEditingSaved(true);
                  }}
                >
                  Revisar conclusão salva
                </button>
              )}
            </div>
          )}

          {action.nextStatus === "COMPLETED" && canFillCompletion && (
            <>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Fotos da conclusão são opcionais. Se desejar, tire até 5 fotos
                no local para complementar o registro do serviço.
              </p>

              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleAddCompletionPhoto}
              />

              <button
                type="button"
                disabled={
                  !isMobileDevice ||
                  completionPhotos.length >= 5 ||
                  completeMutation.isPending
                }
                onClick={() => {
                  if (!isMobileDevice) {
                    setCompletionError(
                      "A conclusão com foto deve ser feita pelo celular, usando a câmera do dispositivo.",
                    );
                    return;
                  }

                  cameraInputRef.current?.click();
                }}
                className="mt-4 flex min-h-14 w-full items-center justify-center rounded-2xl border-2 border-dashed border-green-300 bg-green-50 px-5 py-4 text-base font-bold text-green-700 transition active:scale-[0.98] hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {!isMobileDevice
                  ? "Use o celular para tirar foto"
                  : completionPhotos.length >= 5
                    ? "Limite de 5 fotos atingido"
                    : "Abrir câmera e tirar foto"}
              </button>

              {!isMobileDevice && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">
                  Você pode concluir o serviço sem fotos neste dispositivo.
                  Para anexar fotos, use a câmera do celular.
                </div>
              )}

              {completionPhotos.length > 0 && (
                <div className="mt-4 space-y-3">
                  {completionPhotos.map((photo, index) => (
                    <div
                      key={`${photo.name}-${index}`}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-800">
                          Foto {index + 1}
                        </p>

                        <p className="truncate text-xs text-slate-500">
                          {photo.name}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={completeMutation.isPending}
                        onClick={() => handleRemoveCompletionPhoto(index)}
                        className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-600 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        Remover
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <label className="mt-4 block">
                <span className="text-sm font-bold text-slate-700">
                  Observação opcional
                </span>

                <textarea
                  value={completionNote}
                  disabled={completeMutation.isPending}
                  onChange={(event) => setCompletionNote(event.target.value)}
                  placeholder="Ex: Serviço concluído com sucesso."
                  className="mt-2 min-h-28 w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100 disabled:cursor-not-allowed disabled:opacity-70"
                />
              </label>

              {completionError && (
                <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                  {completionError}
                </div>
              )}

              <button
                type="button"
                disabled={completeMutation.isPending}
                onClick={() => completeMutation.mutate()}
                className="mt-4 flex min-h-14 w-full items-center justify-center rounded-2xl bg-green-700 px-5 py-4 text-base font-bold text-white shadow-lg shadow-green-700/20 transition active:scale-[0.98] hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {completeMutation.isPending ? (
                  <LoadingSpinner
                    size="sm"
                    tone="light"
                    label="Salvando conclusão"
                  />
                ) : (
                  "Concluir serviço"
                )}
              </button>
            </>
          )}
        </section>
      )}

      <ConfirmModal
        open={showConfirmModal}
        title={
          action?.nextStatus === "IN_PROGRESS"
            ? "Iniciar serviço?"
            : "Concluir serviço?"
        }
        description={
          action?.nextStatus === "IN_PROGRESS"
            ? "Confirme que você vai iniciar o atendimento desta solicitação agora."
            : "Confirme apenas se o serviço realmente foi finalizado no local."
        }
        confirmText={
          action?.nextStatus === "IN_PROGRESS"
            ? "Sim, iniciar"
            : "Sim, concluir"
        }
        cancelText="Cancelar"
        loading={statusMutation.isPending}
        onConfirm={() => statusMutation.mutate()}
        onClose={() => setShowConfirmModal(false)}
      />
    </main>
  );
}
