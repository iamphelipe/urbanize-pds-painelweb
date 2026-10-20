import { ClientResponseError } from "./clientResponse";

export const unavailableServiceRequestMessage =
  "Solicitação indisponível ou sem permissão de acesso.";

export function isUnavailableServiceRequestError(error: unknown) {
  return (
    error instanceof ClientResponseError &&
    (error.status === 403 || error.status === 404)
  );
}

export function shouldRetryServiceRequest(failureCount: number, error: unknown) {
  return !isUnavailableServiceRequestError(error) && failureCount < 3;
}

export function getServiceRequestFallbackPath(role?: string) {
  return role === "DEPARTMENT_MANAGER" ? "/dashboard/requests" : "/dashboard";
}
