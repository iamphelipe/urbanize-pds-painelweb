import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";
import { parseClientResponse } from "@/lib/clientResponse";
import { validateRouteDestination } from "@/lib/googleMapsRoutes";

import {
  ServiceRequest,
  ServiceRequestHistoryItem,
  ServiceRequestMapItem,
  ServiceRequestPriority,
  ServiceRequestStatus,
  ThirdPartyProvider,
  ThirdPartyServiceHistoryItem,
} from "@/types/serviceRequest";

interface GetServiceRequestsResponse {
  data: ServiceRequest[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export async function assumeSecretaryExecution(id: string) {
  const response = await fetch(`/api/service-requests/${encodeURIComponent(id)}/assume-execution`, { method: "PATCH" });
  return parseClientResponse<ServiceRequest>(response, "Erro ao assumir execução");
}

export interface CompleteDepartmentExecutionData {
  origin: "SECRETARY" | "THIRD_PARTY" | "SECRETARY_AND_THIRD_PARTY";
  note: string;
  performedAt: string;
  thirdPartyProviderId?: string;
  thirdPartyName?: string;
  thirdPartyDocument?: string;
  externalReference?: string;
}

export async function completeDepartmentExecution(id: string, data: CompleteDepartmentExecutionData) {
  const body = new FormData();
  body.set("origin", data.origin);
  body.set("note", data.note.trim());
  body.set("performedAt", data.performedAt);
  body.set("responsibilityAccepted", "true");
  if (data.thirdPartyProviderId) body.set("thirdPartyProviderId", data.thirdPartyProviderId);
  if (data.thirdPartyName) body.set("thirdPartyName", data.thirdPartyName.trim());
  if (data.thirdPartyDocument) body.set("thirdPartyDocument", data.thirdPartyDocument.trim());
  if (data.externalReference) body.set("externalReference", data.externalReference.trim());
  const response = await fetch(`/api/service-requests/${encodeURIComponent(id)}/department-completion`, { method: "PATCH", body });
  return parseClientResponse<ServiceRequest>(response, "Erro ao registrar conclusão");
}

export async function getThirdPartyProviders(search = "") {
  const params = new URLSearchParams({ search, limit: "100" });
  const response = await fetch(`/api/third-party-providers?${params}`);
  return parseClientResponse<{ data: ThirdPartyProvider[]; meta: { total: number } }>(response, "Erro ao consultar terceiros");
}

export async function getThirdPartyHistory(id: string) {
  const response = await fetch(`/api/third-party-providers/${encodeURIComponent(id)}/history`);
  return parseClientResponse<ThirdPartyServiceHistoryItem[]>(response, "Erro ao consultar histórico do terceiro");
}

interface UpdateServiceRequestStatusData {
  status: string;
  note?: string;
}

interface UpdateServiceRequestPriorityData {
  priority: ServiceRequestPriority;
}

interface ForwardServiceRequestData {
  departmentId: string;
  note?: string;
}

interface CompleteServiceRequestData {
  photos: File[];
  note?: string;
  sync?: { clientCompletionId: string; completionOwnerId: string; requestUpdatedAt: string };
}

export class CompletionSendError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

interface ValidateServiceRequestCompletionData {
  note?: string;
}

interface RejectServiceRequestCompletionData {
  reason: string;
}

interface ReturnServiceRequestToManagerData {
  reason: string;
}

export interface ServiceRequestQueueFilters {
  page: number;
  search?: string;
  status?: string;
  categoryId?: string;
  priority?: string;
  district?: string;
}

export async function getServiceRequests(
  filters: ServiceRequestQueueFilters,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ page: String(filters.page) });
  for (const key of ["search", "status", "categoryId", "priority", "district"] as const) {
    const value = filters[key]?.trim();
    if (value) query.set(key, value);
  }
  const response = await fetch(`/api/service-requests?${query}`, { signal });

  return parseClientResponse<GetServiceRequestsResponse>(
    response,
    "Erro ao listar solicitações",
  );
}

interface ServiceRequestMapApiItem extends Omit<
  ServiceRequestMapItem,
  "latitude" | "longitude"
> {
  latitude: number | string;
  longitude: number | string;
}

interface GetServiceRequestsMapParams {
  status?: ServiceRequestStatus;
  categoryId?: string;
  city?: string;
}

export async function getServiceRequestsMap(
  params?: GetServiceRequestsMapParams,
) {
  const searchParams = new URLSearchParams();

  if (params?.status) {
    searchParams.set("status", params.status);
  }

  if (params?.categoryId) {
    searchParams.set("categoryId", params.categoryId);
  }

  if (params?.city?.trim()) {
    searchParams.set("city", params.city.trim());
  }

  const queryString = searchParams.toString();

  const response = await fetch(
    `/api/service-requests/map${queryString ? `?${queryString}` : ""}`,
  );

  const data = await parseClientResponse<ServiceRequestMapApiItem[]>(
    response,
    "Erro ao carregar solicitações no mapa",
  );

  return data.flatMap((request) => {
    const destination = validateRouteDestination(
      request.latitude,
      request.longitude,
    );

    if (!destination.ok) {
      return [];
    }

    return [
      {
        ...request,
        latitude: destination.latitude,
        longitude: destination.longitude,
      } satisfies ServiceRequestMapItem,
    ];
  });
}

export async function getServiceRequestById(id: string) {
  const response = await fetch(`/api/service-requests/${id}`);

  return parseClientResponse<ServiceRequest>(
    response,
    "Erro ao carregar detalhes da solicitação",
  );
}

export async function getServiceRequestHistory(id: string) {
  const response = await fetch(`/api/service-requests/${id}/history`);

  return parseClientResponse<ServiceRequestHistoryItem[]>(
    response,
    "Erro ao carregar histórico da solicitação",
  );
}

export async function updateServiceRequestStatus(
  id: string,
  data: UpdateServiceRequestStatusData,
) {
  const response = await fetch(`/api/service-requests/${id}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return parseClientResponse<ServiceRequest>(
    response,
    "Erro ao atualizar status da solicitação",
  );
}

export async function updateServiceRequestPriority(
  id: string,
  data: UpdateServiceRequestPriorityData,
) {
  const response = await fetch(
    `/api/service-requests/${encodeURIComponent(id)}/priority`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  );

  return parseClientResponse<ServiceRequest>(
    response,
    "Erro ao atualizar prioridade da solicitação",
  );
}

export async function forwardServiceRequestToDepartment(
  id: string,
  data: ForwardServiceRequestData,
) {
  const response = await fetch(
    `/api/service-requests/${id}/forward-to-department`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  );

  return parseClientResponse<ServiceRequest>(
    response,
    "Erro ao encaminhar solicitação para secretaria",
  );
}

export async function returnServiceRequestToManager(
  id: string,
  data: ReturnServiceRequestToManagerData,
) {
  const response = await fetch(
    `/api/service-requests/${encodeURIComponent(id)}/return-to-manager`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  );

  return parseClientResponse<ServiceRequest>(
    response,
    "Erro ao devolver solicitação para o gestor",
  );
}

export async function validateServiceRequestCompletion(
  id: string,
  data: ValidateServiceRequestCompletionData,
) {
  const response = await fetch(
    `/api/service-requests/${encodeURIComponent(id)}/validate-completion`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  );

  return parseClientResponse<ServiceRequest>(
    response,
    "Erro ao validar conclusão da solicitação",
  );
}

export async function rejectServiceRequestCompletion(
  id: string,
  data: RejectServiceRequestCompletionData,
) {
  const response = await fetch(
    `/api/service-requests/${encodeURIComponent(id)}/reject-completion`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  );

  return parseClientResponse<ServiceRequest>(
    response,
    "Erro ao rejeitar conclusão da solicitação",
  );
}

export async function assignExecutorsToRequest(
  id: string,
  executorIds: string[],
) {
  const response = await fetch(`/api/service-requests/${id}/assign-executor`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ executorIds }),
  });

  return parseClientResponse<ServiceRequest>(
    response,
    "Erro ao atribuir executores",
  );
}

export async function getExecutorAssignedRequests(params?: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}) {
  const searchParams = new URLSearchParams();

  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.status) searchParams.set("status", params.status);
  if (params?.search) searchParams.set("search", params.search);

  const queryString = searchParams.toString();

  const response = await fetch(
    `/api/service-requests/executor/my${queryString ? `?${queryString}` : ""}`,
  );

  return parseClientResponse<GetServiceRequestsResponse>(
    response,
    "Erro ao listar solicitações atribuídas",
  );
}

export async function completeServiceRequest(
  id: string,
  data: CompleteServiceRequestData,
  signal?: AbortSignal,
) {
  const formData = new FormData();

  data.photos.forEach((photo) => {
    formData.append("photos", photo);
  });

  if (data.note?.trim()) {
    formData.append("note", data.note.trim());
  }

  if (data.sync) {
    formData.set("clientCompletionId", data.sync.clientCompletionId);
    formData.set("completionOwnerId", data.sync.completionOwnerId);
    formData.set("requestUpdatedAt", data.sync.requestUpdatedAt);
  }

  const response = await fetch(`/api/service-requests/${encodeURIComponent(id)}/complete`, {
    method: "PATCH",
    body: formData,
    signal,
  });

  if (!response.ok) {
    const body: { message?: unknown } | null = await response.json().catch(() => null);
    throw new CompletionSendError(
      typeof body?.message === "string" ? body.message : "Erro ao concluir serviço",
      response.status,
    );
  }

  const result = await parseClientResponse<{ completionId?: string; completion?: { id: string } }>(
    response, "Erro ao concluir serviço",
  );
  if (data.sync && (result?.completionId ?? result?.completion?.id) !== data.sync.clientCompletionId) {
    throw new CompletionSendError("Não foi possível confirmar o envio com o servidor.", 502);
  }

  return result;
}
