"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { listDepartments } from "@/services/departmentService";
import type { User } from "@/types/auth";
import type {
  SupportTicket,
  SupportTicketOwnerType,
} from "@/types/support";

interface SupportTransferModalProps {
  open: boolean;
  ticket: SupportTicket;
  user: User;
  loading: boolean;
  onClose: () => void;
  onSubmit: (data: {
    targetOwnerType: SupportTicketOwnerType;
    departmentId?: string;
    reason: string;
  }) => Promise<void>;
}

const targetLabels: Record<SupportTicketOwnerType, string> = {
  ADMIN: "Equipe Urbanize",
  MUNICIPALITY: "Gestão Municipal",
  DEPARTMENT: "Secretaria",
};

function getAvailableTargets(
  ticket: SupportTicket,
  user: User,
): SupportTicketOwnerType[] {
  if (user.role === "ADMIN") {
    return ticket.municipality ? ["MUNICIPALITY"] : [];
  }

  if (user.role === "DEPARTMENT_MANAGER") {
    return ["MUNICIPALITY", "ADMIN"];
  }

  if (user.role === "MANAGER") {
    return [
      ...(ticket.ownerType === "MUNICIPALITY"
        ? []
        : ["MUNICIPALITY" as const]),
      "DEPARTMENT",
      "ADMIN",
    ];
  }

  return [];
}

export function SupportTransferModal({
  open,
  ticket,
  user,
  loading,
  onClose,
  onSubmit,
}: SupportTransferModalProps) {
  const targets = useMemo(
    () => getAvailableTargets(ticket, user),
    [ticket, user],
  );
  const [target, setTarget] =
    useState<SupportTicketOwnerType>(targets[0] ?? "MUNICIPALITY");
  const [departmentId, setDepartmentId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const selectedTarget = targets.includes(target)
    ? target
    : targets[0];

  const departmentsQuery = useQuery({
    queryKey: ["departments", "support-transfer"],
    queryFn: () =>
      listDepartments({
        page: 1,
        limit: 50,
        isActive: true,
      }),
    enabled:
      open && user.role === "MANAGER" && selectedTarget === "DEPARTMENT",
  });

  const departments = (departmentsQuery.data?.departments ?? []).filter(
    (department) => department.id !== ticket.department?.id,
  );

  function resetAndClose() {
    setTarget(targets[0] ?? "MUNICIPALITY");
    setDepartmentId("");
    setReason("");
    setError("");
    onClose();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!selectedTarget) {
      setError("Não há destino disponível para este atendimento.");
      return;
    }

    if (selectedTarget === "DEPARTMENT" && !departmentId) {
      setError("Selecione a Secretaria de destino.");
      return;
    }

    if (reason.trim().length < 10) {
      setError("Informe um motivo com pelo menos 10 caracteres.");
      return;
    }

    try {
      await onSubmit({
        targetOwnerType: selectedTarget,
        ...(selectedTarget === "DEPARTMENT" && { departmentId }),
        reason: reason.trim(),
      });
      resetAndClose();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Erro ao encaminhar atendimento.",
      );
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="support-transfer-title"
        className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <button
          type="button"
          onClick={resetAndClose}
          disabled={loading}
          aria-label="Fechar modal"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          ✕
        </button>

        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-green-700 dark:text-green-300">
          Triagem responsável
        </p>
        <h2
          id="support-transfer-title"
          className="mt-2 text-2xl font-bold text-slate-900 dark:text-white"
        >
          Encaminhar atendimento
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          O histórico será preservado e o novo responsável precisará assumir o
          atendimento.
        </p>

        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Destino
            <select
              value={selectedTarget ?? ""}
              onChange={(event) => {
                setTarget(event.target.value as SupportTicketOwnerType);
                setDepartmentId("");
              }}
              className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
            >
              {targets.map((availableTarget) => (
                <option key={availableTarget} value={availableTarget}>
                  {targetLabels[availableTarget]}
                </option>
              ))}
            </select>
          </label>

          {selectedTarget === "DEPARTMENT" && (
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
              <span className="flex items-center gap-2">
                Secretaria de destino
                {departmentsQuery.isLoading && (
                  <LoadingSpinner
                    size="sm"
                    label="Carregando Secretarias"
                  />
                )}
              </span>
              <select
                value={departmentId}
                onChange={(event) => setDepartmentId(event.target.value)}
                disabled={departmentsQuery.isLoading}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
              >
                <option value="">Selecione uma Secretaria</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Motivo do encaminhamento
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={4}
              maxLength={500}
              placeholder="Explique por que este atendimento pertence ao novo responsável..."
              className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
            />
            <span className="mt-1 block text-right text-xs font-normal text-slate-400">
              {reason.length}/500
            </span>
          </label>

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="submit"
              disabled={loading || !selectedTarget || departmentsQuery.isError}
              className="rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <LoadingSpinner
                  size="sm"
                  tone="light"
                  label="Encaminhando atendimento"
                />
              ) : (
                "Confirmar encaminhamento"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
