import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";
import { parseClientResponse } from "@/lib/clientResponse";

import type {
  CreateMunicipalityRegionData,
  MunicipalityRegion,
  MunicipalityRegionsResponse,
  ListMunicipalityRegionsParams,
  UpdateMunicipalityRegionData,
} from "@/types/municipalityRegion";

export async function listMunicipalityRegions(
  params?: ListMunicipalityRegionsParams,
): Promise<MunicipalityRegionsResponse> {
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

  const query = searchParams.toString();

  const response = await fetch(
    `/api/municipality-regions${query ? `?${query}` : ""}`,
  );

  const data = await parseClientResponse<{
    data: MunicipalityRegion[];
    meta: MunicipalityRegionsResponse["pagination"];
  }>(response, "Erro ao listar distritos");

  return {
    regions: data.data,
    pagination: data.meta,
  };
}

export async function findMunicipalityRegionById(
  regionId: string,
): Promise<MunicipalityRegion> {
  const response = await fetch(
    `/api/municipality-regions/${regionId}`,
  );

  return parseClientResponse<MunicipalityRegion>(
    response,
    "Erro ao buscar distrito",
  );
}

export async function createMunicipalityRegion(
  data: CreateMunicipalityRegionData,
): Promise<MunicipalityRegion> {
  const response = await fetch("/api/municipality-regions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return parseClientResponse<MunicipalityRegion>(
    response,
    "Erro ao cadastrar distrito",
  );
}

export async function updateMunicipalityRegion(
  regionId: string,
  data: UpdateMunicipalityRegionData,
): Promise<MunicipalityRegion> {
  const response = await fetch(
    `/api/municipality-regions/${regionId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  );

  return parseClientResponse<MunicipalityRegion>(
    response,
    "Erro ao atualizar distrito",
  );
}

export async function updateMunicipalityRegionStatus(
  regionId: string,
  isActive: boolean,
): Promise<MunicipalityRegion> {
  return updateMunicipalityRegion(regionId, {
    isActive,
  });
}