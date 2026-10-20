import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";

import type {
  UserRole,
  UsersResponse,
  User,
  UpdateUserData,
} from "@/types/user";

import type { CreateManagerData } from "@/types/municipality";

import { parseClientResponse } from "@/lib/clientResponse";

interface ListUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  isActive?: boolean;
}

function handleResponse<T>(
  response: Response,
  fallbackErrorMessage = "Erro na requisição",
): Promise<T> {
  return parseClientResponse<T>(response, fallbackErrorMessage);
}

export async function listUsers(params?: ListUsersParams) {
  const searchParams = new URLSearchParams();

  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.search) searchParams.set("search", params.search);
  if (params?.role) searchParams.set("role", params.role);

  if (typeof params?.isActive === "boolean") {
    searchParams.set("isActive", String(params.isActive));
  }

  const query = searchParams.toString();

  const response = await fetch(`/api/users${query ? `?${query}` : ""}`);

  const data = await handleResponse<{
    data: User[];
    meta?: UsersResponse["meta"];
    pagination?: UsersResponse["meta"];
  }>(response);

  return {
    users: data.data,
    pagination: data.pagination ?? data.meta,
  };
}

export async function updateUserRole(userId: string, role: UserRole) {
  const response = await fetch(`/api/users/${userId}/role`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ role }),
  });

  return handleResponse<User>(response);
}

export async function updateUserStatus(userId: string, isActive: boolean) {
  const response = await fetch(`/api/users/${userId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ isActive }),
  });

  return handleResponse<User>(response);
}

export async function updateUser(userId: string, data: UpdateUserData) {
  const response = await fetch(`/api/users/${userId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return handleResponse<User>(response);
}

export async function createManager(data: CreateManagerData) {
  const response = await fetch("/api/users/managers", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return handleResponse<User>(response, "Erro ao cadastrar gestor");
}
