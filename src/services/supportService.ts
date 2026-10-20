import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";
import { parseClientResponse } from "@/lib/clientResponse";
import type {
  SupportMessage,
  SupportMessagePage,
  SupportMessageVisibility,
  SupportTicket,
  SupportTicketCategory,
  SupportTicketOwnerType,
  SupportTicketPage,
  SupportTicketScope,
  SupportTicketStatus,
} from "@/types/support";

export interface ListSupportTicketsParams {
  page?: number;
  limit?: number;
  status?: SupportTicketStatus;
  scope?: SupportTicketScope;
  category?: SupportTicketCategory;
  search?: string;
  mine?: boolean;
}

export async function listSupportTickets(
  params: ListSupportTicketsParams = {},
) {
  const searchParams = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
  });

  if (params.status) searchParams.set("status", params.status);
  if (params.scope) searchParams.set("scope", params.scope);
  if (params.category) searchParams.set("category", params.category);
  if (params.search) searchParams.set("search", params.search);
  if (params.mine !== undefined) {
    searchParams.set("mine", String(params.mine));
  }

  const response = await fetch(
    `/api/support/tickets?${searchParams.toString()}`,
    { cache: "no-store" },
  );

  return parseClientResponse<SupportTicketPage>(
    response,
    "Erro ao listar atendimentos",
  );
}

export async function getSupportTicket(ticketId: string) {
  const response = await fetch(
    `/api/support/tickets/${encodeURIComponent(ticketId)}`,
    { cache: "no-store" },
  );

  return parseClientResponse<SupportTicket>(
    response,
    "Erro ao carregar atendimento",
  );
}

export async function listSupportMessages(
  ticketId: string,
  cursor?: string,
) {
  const searchParams = new URLSearchParams({ limit: "50" });

  if (cursor) searchParams.set("cursor", cursor);

  const response = await fetch(
    `/api/support/tickets/${encodeURIComponent(ticketId)}/messages?${searchParams.toString()}`,
    { cache: "no-store" },
  );

  return parseClientResponse<SupportMessagePage>(
    response,
    "Erro ao carregar mensagens",
  );
}

export async function claimSupportTicket(ticketId: string) {
  const response = await fetch(
    `/api/support/tickets/${encodeURIComponent(ticketId)}/claim`,
    { method: "PATCH" },
  );

  return parseClientResponse<SupportTicket>(
    response,
    "Erro ao assumir atendimento",
  );
}

export async function updateSupportTicketStatus(
  ticketId: string,
  status: SupportTicketStatus,
) {
  const response = await fetch(
    `/api/support/tickets/${encodeURIComponent(ticketId)}/status`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    },
  );

  return parseClientResponse<SupportTicket>(
    response,
    "Erro ao atualizar status do atendimento",
  );
}

export async function transferSupportTicket(
  ticketId: string,
  data: {
    targetOwnerType: SupportTicketOwnerType;
    departmentId?: string;
    reason: string;
  },
) {
  const response = await fetch(
    `/api/support/tickets/${encodeURIComponent(ticketId)}/transfer`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
  );

  return parseClientResponse<SupportTicket>(
    response,
    "Erro ao encaminhar atendimento",
  );
}

export async function markSupportTicketRead(ticketId: string) {
  const response = await fetch(
    `/api/support/tickets/${encodeURIComponent(ticketId)}/read`,
    { method: "POST" },
  );

  return parseClientResponse<{
    ticketId: string;
    lastReadAt: string;
  }>(response, "Erro ao marcar atendimento como lido");
}

export async function sendSupportMessage(
  ticketId: string,
  data: {
    content: string;
    visibility: SupportMessageVisibility;
    clientMessageId: string;
  },
) {
  const response = await fetch(
    `/api/support/tickets/${encodeURIComponent(ticketId)}/messages`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
  );

  return parseClientResponse<SupportMessage>(
    response,
    "Erro ao enviar mensagem",
  );
}
