import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";

import type { Municipality } from "@/types/municipality";

interface CreateMunicipalityData {
  name: string;
  state: string;
}

interface UpdateMunicipalityData {
  name: string;
  state: string;
}

interface ListMunicipalitiesParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: "ACTIVE" | "INACTIVE";
}

interface MunicipalitiesResponse {
  municipalities: Municipality[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}


async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Erro na requisição");
  }

  return data;
}

export async function listMunicipalities(
  params?: ListMunicipalitiesParams,
): Promise<MunicipalitiesResponse> {
  const searchParams = new URLSearchParams();

  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.search) searchParams.set("search", params.search);
  if (params?.status) searchParams.set("status", params.status);

  const query = searchParams.toString();

  const response = await fetch(
    `/api/municipalities${query ? `?${query}` : ""}`,
  );

  const data = await handleResponse<{
    data: Municipality[];
    meta: MunicipalitiesResponse["pagination"];
  }>(response);

  return {
    municipalities: data.data,
    pagination: data.meta,
  };
}

export async function createMunicipality(data: CreateMunicipalityData) {
  const response = await fetch("/api/municipalities", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return handleResponse<Municipality>(response);
}

export async function updateMunicipality(
  municipalityId: string,
  data: UpdateMunicipalityData,
) {
  const response = await fetch(`/api/municipalities/${municipalityId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return handleResponse<Municipality>(response);
}

export async function updateMunicipalityStatus(
  municipalityId: string,
  status: "ACTIVE" | "INACTIVE",
) {
  const response = await fetch(`/api/municipalities/${municipalityId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });

  return handleResponse<Municipality>(response);
}