import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";
import { parseClientResponse } from "@/lib/clientResponse";

import type { User, UsersResponse } from "@/types/user";

interface ListExecutorsParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}

export interface CreateExecutorData {
  departmentId?: string;
  name: string;
  email: string;
  password: string;
  phone?: string;
  cpf: string;
  birthDate?: string;
}

function buildQuery(params?: ListExecutorsParams) {
  const searchParams = new URLSearchParams();

  if (params?.page) {
    searchParams.set("page", String(params.page));
  }

  if (params?.limit) {
    searchParams.set("limit", String(params.limit));
  }

  if (params?.search) {
    searchParams.set("search", params.search);
  }

  if (params?.isActive !== undefined) {
    searchParams.set("isActive", String(params.isActive));
  }

  return searchParams.toString();
}

export async function listExecutors(
  params?: ListExecutorsParams,
): Promise<UsersResponse> {
  const query = buildQuery(params);

  const response = await fetch(
    `/api/users/executors${query ? `?${query}` : ""}`,
  );

  return parseClientResponse<UsersResponse>(
    response,
    "Erro ao listar executores",
  );
}

export async function createExecutor(
  data: CreateExecutorData,
): Promise<User> {
  const response = await fetch("/api/users/executors", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return parseClientResponse<User>(
    response,
    "Erro ao cadastrar executor",
  );
}

export async function updateExecutorStatus(
  userId: string,
  isActive: boolean,
): Promise<User> {
  const response = await fetch(
    `/api/users/executors/${encodeURIComponent(userId)}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ isActive }),
    },
  );

  return parseClientResponse<User>(
    response,
    "Erro ao atualizar status do executor",
  );
}
