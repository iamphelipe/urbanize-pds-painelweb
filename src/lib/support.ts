import type { User } from "@/types/auth";
import type {
  SupportTicket,
  SupportTicketCategory,
  SupportTicketOwnerType,
  SupportTicketScope,
  SupportTicketStatus,
} from "@/types/support";

export const supportStatusLabels: Record<SupportTicketStatus, string> = {
  NEW: "Novo",
  IN_PROGRESS: "Em atendimento",
  WAITING_CITIZEN: "Aguardando cidadão",
  RESOLVED: "Resolvido",
  CLOSED: "Encerrado",
  CANCELED: "Cancelado",
};

export const supportStatusStyles: Record<SupportTicketStatus, string> = {
  NEW: "border-blue-200 bg-blue-50 text-blue-700",
  IN_PROGRESS: "border-emerald-200 bg-emerald-50 text-emerald-700",
  WAITING_CITIZEN: "border-amber-200 bg-amber-50 text-amber-700",
  RESOLVED: "border-violet-200 bg-violet-50 text-violet-700",
  CLOSED: "border-slate-200 bg-slate-100 text-slate-700",
  CANCELED: "border-red-200 bg-red-50 text-red-700",
};

export const supportScopeLabels: Record<SupportTicketScope, string> = {
  PLATFORM: "Plataforma Urbanize",
  MUNICIPAL_SERVICE: "Atendimento municipal",
};

export const supportCategoryLabels: Record<SupportTicketCategory, string> = {
  ACCOUNT_ACCESS: "Acesso à conta",
  ACCOUNT_DATA: "Dados da conta",
  TECHNICAL_ERROR: "Erro técnico",
  SERVICE_REQUEST_DELAY: "Atraso na solicitação",
  SERVICE_REQUEST_EXECUTION: "Execução da solicitação",
  SERVICE_REQUEST_RESULT: "Resultado da solicitação",
  MUNICIPAL_GENERAL: "Assunto municipal",
  OTHER: "Outro assunto",
};

export const supportOwnerLabels: Record<SupportTicketOwnerType, string> = {
  ADMIN: "Equipe Urbanize",
  MUNICIPALITY: "Gestão Municipal",
  DEPARTMENT: "Secretaria",
};

export const terminalSupportStatuses = new Set<SupportTicketStatus>([
  "CLOSED",
  "CANCELED",
]);

const nextStatusByCurrent: Record<
  SupportTicketStatus,
  SupportTicketStatus[]
> = {
  NEW: ["IN_PROGRESS"],
  IN_PROGRESS: ["WAITING_CITIZEN", "RESOLVED"],
  WAITING_CITIZEN: ["IN_PROGRESS", "RESOLVED"],
  RESOLVED: ["IN_PROGRESS", "CLOSED"],
  CLOSED: [],
  CANCELED: [],
};

export function getNextSupportStatuses(status: SupportTicketStatus) {
  return nextStatusByCurrent[status];
}

export function staffOwnsSupportTicket(
  ticket: Pick<SupportTicket, "ownerType" | "municipality" | "department">,
  user: User,
) {
  if (user.role === "ADMIN") {
    return ticket.ownerType === "ADMIN";
  }

  if (user.role === "MANAGER") {
    return (
      ticket.ownerType === "MUNICIPALITY" &&
      ticket.municipality?.id === user.municipalityId
    );
  }

  if (user.role === "DEPARTMENT_MANAGER") {
    return (
      ticket.ownerType === "DEPARTMENT" &&
      ticket.municipality?.id === user.municipalityId &&
      ticket.department?.id === user.departmentId
    );
  }

  return false;
}

export function canTransferSupportTicket(ticket: SupportTicket, user: User) {
  if (terminalSupportStatuses.has(ticket.status)) {
    return false;
  }

  if (user.role === "MANAGER") {
    return (
      ticket.scope === "MUNICIPAL_SERVICE" &&
      ticket.municipality?.id === user.municipalityId
    );
  }

  if (user.role === "ADMIN") {
    return Boolean(ticket.municipality) && staffOwnsSupportTicket(ticket, user);
  }

  return staffOwnsSupportTicket(ticket, user);
}

export function formatSupportDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}
