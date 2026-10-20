import type {
  PasswordRecoveryMessageResponse,
  RequestPasswordRecoveryPayload,
  ResetPasswordWithRecoveryPayload,
  VerifyPasswordRecoveryPayload,
  VerifyPasswordRecoveryResponse,
} from "@/types/passwordRecovery";

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || "Não foi possível concluir a recuperação de senha",
    );
  }

  return data as T;
}

export async function requestPasswordRecovery(
  payload: RequestPasswordRecoveryPayload,
 ) {
  const response = await fetch("/api/auth/password-recovery/request", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  return handleResponse<PasswordRecoveryMessageResponse>(response);
}

export async function verifyPasswordRecoveryCode(
  payload: VerifyPasswordRecoveryPayload,
 ) {
  const response = await fetch("/api/auth/password-recovery/verify", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  return handleResponse<VerifyPasswordRecoveryResponse>(response);
}

export async function resetPasswordWithRecovery(
  payload: ResetPasswordWithRecoveryPayload,
 ) {
  const response = await fetch("/api/auth/password-recovery/reset", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  return handleResponse<PasswordRecoveryMessageResponse>(response);
}
