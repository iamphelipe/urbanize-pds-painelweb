import type { ServiceRequestStatus } from "@/types/serviceRequest";

export const serviceRequestStatusLabels: Record<
  ServiceRequestStatus,
  string
> = {
  RECEIVED: "Recebida",
  IN_ANALYSIS: "Em análise",
  FORWARDED_TO_DEPARTMENT: "Encaminhada à Secretaria",
  TEAM_ASSIGNED: "Equipe designada",
  ASSIGNED_TO_EXECUTOR: "Executor atribuído",
  IN_PROGRESS: "Em andamento",
  WAITING_DEPARTMENT_VALIDATION: "Aguardando validação da Secretaria",
  COMPLETED: "Concluída",
  RETURNED: "Devolvida ao Gestor",
  CANCELED: "Cancelada",
};

export const serviceRequestStatusStyles: Record<
  ServiceRequestStatus,
  string
> = {
  RECEIVED: "bg-slate-100 text-slate-700",
  IN_ANALYSIS: "bg-purple-50 text-purple-700",
  FORWARDED_TO_DEPARTMENT: "bg-amber-50 text-amber-700",
  TEAM_ASSIGNED: "bg-violet-50 text-violet-700",
  ASSIGNED_TO_EXECUTOR: "bg-indigo-50 text-indigo-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700",
  WAITING_DEPARTMENT_VALIDATION: "bg-cyan-50 text-cyan-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  RETURNED: "bg-orange-50 text-orange-700",
  CANCELED: "bg-red-50 text-red-700",
};

export function getServiceRequestStatusLabel(status: string) {
  return (
    serviceRequestStatusLabels[status as ServiceRequestStatus] ??
    status
  );
}

export function getServiceRequestStatusStyle(status: string) {
  return (
    serviceRequestStatusStyles[status as ServiceRequestStatus] ??
    "bg-slate-100 text-slate-700"
  );
}

export function translateServiceRequestStatusText(value: string) {
  return Object.entries(serviceRequestStatusLabels).reduce(
    (text, [status, label]) => text.replaceAll(status, label),
    value,
  );
}
