"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ConfirmModal } from "@/components/ConfirmModal";

import { listDepartments } from "@/services/departmentService";
import { forwardServiceRequestToDepartment } from "@/services/serviceRequestService";
import { useAuthStore } from "@/store/authStore";
import type { ServiceRequest } from "@/types/serviceRequest";

interface ForwardToDepartmentCardProps {
  request: ServiceRequest;
}

export function ForwardToDepartmentCard({
  request,
}: ForwardToDepartmentCardProps) {
  const userRole = useAuthStore((state) => state.user?.role);
  const queryClient = useQueryClient();

  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
  const [note, setNote] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isForwardConfirmOpen, setIsForwardConfirmOpen] = useState(false);

  const canForward = userRole === "MANAGER" && request.status === "IN_ANALYSIS";

  const {
    data: departmentsResponse,
    isLoading: isLoadingDepartments,
    isError: isDepartmentsError,
  } = useQuery({
    queryKey: ["departments", "forward-select", "active"],
    queryFn: () =>
      listDepartments({
        page: 1,
        limit: 100,
        isActive: true,
      }),
    enabled: canForward,
  });

  const departments = departmentsResponse?.departments ?? [];

  const selectedDepartment = departments.find(
    (department) => department.id === selectedDepartmentId,
  );

  const forwardMutation = useMutation({
    mutationFn: () =>
      forwardServiceRequestToDepartment(request.id, {
        departmentId: selectedDepartmentId,
        note: note.trim() || undefined,
      }),

    onSuccess: () => {
      setIsForwardConfirmOpen(false);
      setSelectedDepartmentId("");
      setNote("");
      setSuccessMessage("Solicitação encaminhada com sucesso.");

      queryClient.invalidateQueries({
        queryKey: ["service-request", request.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["service-request-history", request.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["service-requests"],
      });
      queryClient.invalidateQueries({
        queryKey: ["dashboard-stats"],
      });
      queryClient.invalidateQueries({
        queryKey: ["departments"],
      });
    },

    onError: () => {
      setIsForwardConfirmOpen(false);
    },
  });

  if (!canForward && !request.department) {
    return null;
  }

  return (
    <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-slate-700 dark:bg-slate-900">
      {request.department && (
        <div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                Secretaria responsável
              </p>

              <h2 className="mt-1 text-lg font-bold text-slate-900">
                {request.department.name}
              </h2>
            </div>

            <span
              className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                request.department.isActive
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {request.department.isActive
                ? "Secretaria ativa"
                : "Secretaria inativa"}
            </span>
          </div>

          {(request.forwardedBy || request.forwardedAt) && (
            <div className="mt-4 grid gap-3 border-t border-amber-200 dark:border-slate-700 pt-4 md:grid-cols-2">
              {request.forwardedBy && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Encaminhada por
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {request.forwardedBy.name}
                  </p>
                </div>
              )}

              {request.forwardedAt && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Encaminhada em
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {new Date(request.forwardedAt).toLocaleString("pt-BR")}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {canForward && (
        <div
          className={
            request.department ? "mt-6 border-t border-amber-200 dark:border-slate-700 pt-6" : ""
          }
        >
          <h2 className="text-lg font-bold text-slate-900">
            Encaminhar para uma Secretaria
          </h2>

          <p className="mt-1 text-sm leading-6 text-slate-600">
            Selecione a Secretaria que ficará responsável por esta solicitação.
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="forward-department"
                className="flex items-center gap-2 text-sm font-medium text-slate-700"
              >
                Secretaria
                {isLoadingDepartments && (
                  <LoadingSpinner
                    size="sm"
                    label="Carregando Secretarias"
                  />
                )}
              </label>

              <select
                id="forward-department"
                value={selectedDepartmentId}
                onChange={(event) =>
                  setSelectedDepartmentId(event.target.value)
                }
                disabled={isLoadingDepartments || forwardMutation.isPending}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">Selecione uma Secretaria</option>

                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>

              {isDepartmentsError && (
                <p className="mt-2 text-sm font-medium text-red-600">
                  Não foi possível carregar as Secretarias.
                </p>
              )}

              {!isLoadingDepartments &&
                !isDepartmentsError &&
                departments.length === 0 && (
                  <p className="mt-2 text-sm font-medium text-amber-700">
                    Nenhuma Secretaria ativa está disponível.
                  </p>
                )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="forward-note"
                  className="text-sm font-medium text-slate-700"
                >
                  Observação opcional
                </label>

                <span className="text-xs text-slate-500">
                  {note.length}/500
                </span>
              </div>

              <textarea
                id="forward-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={500}
                rows={4}
                disabled={forwardMutation.isPending}
                placeholder="Informe uma orientação para a Secretaria, se necessário."
                className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={
              !selectedDepartment ||
              isLoadingDepartments ||
              forwardMutation.isPending
            }
            onClick={() => {
              if (selectedDepartment) {
                setIsForwardConfirmOpen(true);
              }
            }}
            className="mt-4 rounded-xl bg-amber-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {forwardMutation.isPending ? (
              <LoadingSpinner
                size="sm"
                tone="light"
                label="Encaminhando solicitação"
              />
            ) : (
              "Confirmar encaminhamento"
            )}
          </button>

          {forwardMutation.isError && (
            <p className="mt-3 text-sm font-medium text-red-600">
              {forwardMutation.error.message}
            </p>
          )}

          {successMessage && (
            <p className="mt-3 text-sm font-medium text-emerald-700">
              {successMessage}
            </p>
          )}
        </div>
      )}

      <ConfirmModal
        open={isForwardConfirmOpen}
        title="Encaminhar solicitação?"
        description={
          <>
            A solicitação será encaminhada para{" "}
            <strong className="font-semibold text-slate-900">
              {selectedDepartment?.name}
            </strong>
            . A Secretaria passará a ser responsável pelo atendimento.
          </>
        }
        confirmText="Confirmar encaminhamento"
        loadingText="Encaminhando..."
        loading={forwardMutation.isPending}
        variant="warning"
        onConfirm={() => {
          if (selectedDepartment && !forwardMutation.isPending) {
            forwardMutation.mutate();
          }
        }}
        onClose={() => {
          if (!forwardMutation.isPending) {
            setIsForwardConfirmOpen(false);
          }
        }}
      />
    </div>
  );
}
