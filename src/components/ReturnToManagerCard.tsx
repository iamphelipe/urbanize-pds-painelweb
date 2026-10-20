"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { ConfirmModal } from "@/components/ConfirmModal";
import { returnServiceRequestToManager } from "@/services/serviceRequestService";
import { useAuthStore } from "@/store/authStore";
import type { ServiceRequest } from "@/types/serviceRequest";

interface ReturnToManagerCardProps {
  request: ServiceRequest;
}

export function ReturnToManagerCard({
  request,
}: ReturnToManagerCardProps) {
  const userRole = useAuthStore((state) => state.user?.role);
  const queryClient = useQueryClient();
  const router = useRouter();

  const [reason, setReason] = useState("");
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const canReturn =
    userRole === "DEPARTMENT_MANAGER" &&
    (request.status === "FORWARDED_TO_DEPARTMENT" ||
      request.status === "ASSIGNED_TO_EXECUTOR");

  const returnedReason = request.returnedReason?.trim();
  const shouldShowReturnedReason =
    request.status === "RETURNED" && Boolean(returnedReason);

  async function refreshQueries() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["service-request", request.id],
        refetchType: "none",
      }),
      queryClient.invalidateQueries({
        queryKey: ["service-request-history", request.id],
        refetchType: "none",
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
      queryClient.invalidateQueries({
        queryKey: ["executors"],
      }),
    ]);
  }

  const returnMutation = useMutation({
    mutationFn: () =>
      returnServiceRequestToManager(request.id, {
        reason: reason.trim(),
      }),

    onSuccess: async () => {
      setIsConfirmOpen(false);
      setReason("");
      await refreshQueries();
      router.replace("/dashboard/requests");
    },

    onError: () => {
      setIsConfirmOpen(false);
    },
  });

  if (shouldShowReturnedReason) {
    return (
      <section className="mt-6 rounded-2xl border border-orange-200 bg-orange-50/70 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-orange-700">
              Devolvida pela Secretaria
            </p>

            <h2 className="mt-1 text-lg font-bold text-slate-900">
              Solicitação devolvida ao gestor
            </h2>
          </div>

          <span className="w-fit rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
            Revisão municipal necessária
          </span>
        </div>

        <div className="mt-4 rounded-xl border border-orange-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Motivo informado
          </p>

          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
            {returnedReason}
          </p>
        </div>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          O gestor municipal deve revisar a solicitação antes de encaminhá-la
          novamente ou cancelá-la.
        </p>
      </section>
    );
  }

  if (!canReturn) return null;

  const normalizedReason = reason.trim();
  const canSubmit =
    normalizedReason.length >= 10 && normalizedReason.length <= 500;

  return (
    <>
      <section className="mt-6 rounded-2xl border border-orange-200 bg-orange-50/60 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-orange-700">
            Retornar para análise municipal
          </p>

          <h2 className="mt-1 text-lg font-bold text-slate-900">
            Devolver solicitação ao gestor
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Use esta ação quando a solicitação não for de competência da
            Secretaria ou precisar de uma nova decisão do gestor municipal.
          </p>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="return-to-manager-reason"
              className="text-sm font-medium text-slate-700"
            >
              Motivo da devolução
            </label>

            <span className="text-xs text-slate-500">
              {reason.length}/500
            </span>
          </div>

          <textarea
            id="return-to-manager-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            rows={4}
            disabled={returnMutation.isPending}
            placeholder="Explique por que a solicitação deve retornar ao gestor municipal."
            className="mt-2 w-full resize-y rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-orange-600 focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:opacity-60"
          />

          <div className="mt-1 flex items-center justify-between gap-3 text-xs text-slate-500">
            <span>Mínimo de 10 caracteres</span>

            {request.status === "ASSIGNED_TO_EXECUTOR" && (
              <span className="font-medium text-orange-700">
                Os executores atribuídos serão removidos
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={!canSubmit || returnMutation.isPending}
          onClick={() => setIsConfirmOpen(true)}
          className="mt-4 rounded-xl bg-orange-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {returnMutation.isPending ? (
            <LoadingSpinner
              size="sm"
              tone="light"
              label="Devolvendo ao gestor"
            />
          ) : (
            "Devolver ao gestor"
          )}
        </button>

        {returnMutation.isError && (
          <p className="mt-3 text-sm font-medium text-red-600">
            {returnMutation.error.message}
          </p>
        )}
      </section>

      <ConfirmModal
        open={isConfirmOpen}
        title="Devolver solicitação ao gestor?"
        description={
          <>
            A solicitação voltará para a análise municipal e deixará de estar
            vinculada a esta Secretaria.
            {request.status === "ASSIGNED_TO_EXECUTOR" && (
              <>
                {" "}
                Os vínculos com os executores atribuídos também serão
                removidos.
              </>
            )}
          </>
        }
        confirmText="Confirmar devolução"
        loadingText="Devolvendo..."
        loading={returnMutation.isPending}
        variant="warning"
        onConfirm={() => {
          if (canSubmit && !returnMutation.isPending) {
            returnMutation.mutate();
          }
        }}
        onClose={() => {
          if (!returnMutation.isPending) {
            setIsConfirmOpen(false);
          }
        }}
      />
    </>
  );
}
