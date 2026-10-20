"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ConfirmModal } from "@/components/ConfirmModal";

import {
  rejectServiceRequestCompletion,
  validateServiceRequestCompletion,
} from "@/services/serviceRequestService";
import { useAuthStore } from "@/store/authStore";
import type { ServiceRequest } from "@/types/serviceRequest";

interface CompletionReviewActionsProps {
  request: ServiceRequest;
}

export function CompletionReviewActions({
  request,
}: CompletionReviewActionsProps) {
  const userRole = useAuthStore((state) => state.user?.role);
  const queryClient = useQueryClient();

  const [approvalNote, setApprovalNote] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [reviewAction, setReviewAction] = useState<"approve" | "reject" | null>(
    null,
  );

  async function refreshQueries() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["service-request", request.id],
      }),
      queryClient.invalidateQueries({
        queryKey: ["service-request-history", request.id],
      }),
      queryClient.invalidateQueries({
        queryKey: ["service-requests"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["executor-assigned-requests"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["dashboard-stats"],
      }),
    ]);
  }

  const validateMutation = useMutation({
    mutationFn: () =>
      validateServiceRequestCompletion(request.id, {
        note: approvalNote.trim() || undefined,
      }),

    onSuccess: async () => {
      setReviewAction(null);
      setApprovalNote("");
      await refreshQueries();
    },
    onError: () => {
      setReviewAction(null);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () =>
      rejectServiceRequestCompletion(request.id, {
        reason: rejectionReason.trim(),
      }),

    onSuccess: async () => {
      setReviewAction(null);
      setRejectionReason("");
      await refreshQueries();
    },
    onError: () => {
      setReviewAction(null);
    },
  });

  const canReview =
    userRole === "DEPARTMENT_MANAGER" &&
    request.status === "WAITING_DEPARTMENT_VALIDATION" &&
    request.completion?.status === "PENDING";

  if (!canReview) return null;

  const isPending = validateMutation.isPending || rejectMutation.isPending;

  const normalizedRejectionReason = rejectionReason.trim();
  const canReject = normalizedRejectionReason.length >= 10;

  function handleApprove() {
    setReviewAction("approve");
  }

  function handleReject() {
    if (canReject) {
      setReviewAction("reject");
    }
  }

  return (
    <>
      <section className="mt-6 rounded-3xl border border-cyan-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Validação da Secretaria
          </h2>

          <p className="mt-1 text-sm leading-6 text-slate-500">
            Confira o registro do executor antes de aprovar ou rejeitar a
            conclusão. Fotos e observações são opcionais.
          </p>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
            <h3 className="font-bold text-emerald-800">Aprovar comprovação</h3>

            <label
              htmlFor="completion-approval-note"
              className="mt-4 block text-sm font-medium text-slate-700"
            >
              Observação opcional
            </label>

            <textarea
              id="completion-approval-note"
              value={approvalNote}
              onChange={(event) => setApprovalNote(event.target.value)}
              maxLength={500}
              disabled={isPending}
              placeholder="Ex: Serviço executado e comprovado corretamente."
              className="mt-2 min-h-28 w-full resize-y rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <p className="mt-1 text-right text-xs text-slate-500">
              {approvalNote.length}/500
            </p>

            <button
              type="button"
              disabled={isPending}
              onClick={handleApprove}
              className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {validateMutation.isPending ? (
                <LoadingSpinner
                  size="sm"
                  tone="light"
                  label="Aprovando comprovação"
                />
              ) : (
                "Aprovar e concluir"
              )}
            </button>

            {validateMutation.isError && (
              <p className="mt-3 text-sm font-medium text-red-600">
                {validateMutation.error.message}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-red-200 bg-red-50/50 p-5">
            <h3 className="font-bold text-red-800">Rejeitar comprovação</h3>

            <label
              htmlFor="completion-rejection-reason"
              className="mt-4 block text-sm font-medium text-slate-700"
            >
              Motivo da rejeição
            </label>

            <textarea
              id="completion-rejection-reason"
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              maxLength={500}
              disabled={isPending}
              placeholder="Explique o que precisa ser corrigido ou comprovado novamente."
              className="mt-2 min-h-28 w-full resize-y rounded-xl border border-red-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-red-600 focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <div className="mt-1 flex justify-between text-xs text-slate-500">
              <span>Mínimo de 10 caracteres</span>
              <span>{rejectionReason.length}/500</span>
            </div>

            <button
              type="button"
              disabled={!canReject || isPending}
              onClick={handleReject}
              className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-red-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {rejectMutation.isPending ? (
                <LoadingSpinner
                  size="sm"
                  tone="light"
                  label="Rejeitando comprovação"
                />
              ) : (
                "Rejeitar e solicitar correção"
              )}
            </button>

            {rejectMutation.isError && (
              <p className="mt-3 text-sm font-medium text-red-600">
                {rejectMutation.error.message}
              </p>
            )}
          </div>
        </div>
      </section>
      <ConfirmModal
        open={reviewAction !== null}
        title={
          reviewAction === "approve"
            ? "Aprovar comprovação?"
            : "Rejeitar comprovação?"
        }
        description={
          reviewAction === "approve" ? (
            <>
              A comprovação será aprovada e a solicitação será marcada como{" "}
              <strong className="font-semibold text-slate-900">
                concluída
              </strong>
              . O executor não poderá enviar uma nova comprovação.
            </>
          ) : (
            <>
              A comprovação será rejeitada e o serviço voltará para{" "}
              <strong className="font-semibold text-slate-900">
                em andamento
              </strong>
              . O executor deverá corrigir o serviço e registrar uma nova
              conclusão. As fotos são opcionais.
            </>
          )
        }
        confirmText={
          reviewAction === "approve"
            ? "Aprovar e concluir"
            : "Rejeitar comprovação"
        }
        loadingText={
          reviewAction === "approve" ? "Aprovando..." : "Rejeitando..."
        }
        loading={isPending}
        variant={reviewAction === "approve" ? "success" : "danger"}
        onConfirm={() => {
          if (isPending) return;

          if (reviewAction === "approve") {
            validateMutation.mutate();
          }

          if (reviewAction === "reject" && canReject) {
            rejectMutation.mutate();
          }
        }}
        onClose={() => {
          if (!isPending) {
            setReviewAction(null);
          }
        }}
      />
    </>
  );
}
