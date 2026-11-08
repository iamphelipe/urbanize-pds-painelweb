import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";

import type {
  ChangePasswordPayload,
  MessageResponse,
  ProfileResponse,
  UpdateProfilePayload,
  UpdateProfileResponse,
} from "@/types/profile";

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || "Não foi possível concluir a operação");
  }

  return data as T;
}

export async function getProfile() {
  const response = await fetch("/api/profile", {
    cache: "no-store",
  });

  return handleResponse<ProfileResponse>(response);
}

export async function updateProfile(payload: UpdateProfilePayload) {
  const response = await fetch("/api/profile", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return handleResponse<UpdateProfileResponse>(response);
}

export async function changePassword(payload: ChangePasswordPayload) {
  const response = await fetch("/api/profile/password", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return handleResponse<MessageResponse>(response);
}

async function changeEmailStep(
  step: "request-code" | "confirm",
  payload: { email: string; currentPassword: string } | { code: string; currentEmailCode: string },
) {
  const response = await fetch(`/api/profile/email-change/${step}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  return handleResponse<MessageResponse & { email: string }>(response);
}

export function requestStaffEmailChange(payload: { email: string; currentPassword: string }) {
  return changeEmailStep("request-code", payload);
}

export function confirmStaffEmailChange(payload: { code: string; currentEmailCode: string }) {
  return changeEmailStep("confirm", payload);
}
