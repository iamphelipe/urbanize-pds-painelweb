import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";
import { parseClientResponse } from "@/lib/clientResponse";

import type {
  CreateDepartmentData,
  Department,
  DepartmentsResponse,
  ListDepartmentsParams,
  UpdateDepartmentData,
} from "@/types/department";

export async function listDepartments(
  params?: ListDepartmentsParams,
): Promise<DepartmentsResponse> {
  const searchParams = new URLSearchParams();

  if (params?.municipalityId) searchParams.set("municipalityId", params.municipalityId);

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

  const response = await fetch(`/api/departments${query ? `?${query}` : ""}`);

  const data = await parseClientResponse<{
    data: Department[];
    meta: DepartmentsResponse["pagination"];
  }>(response, "Erro ao listar secretarias");

  return {
    departments: data.data,
    pagination: data.meta,
  };
}

export async function findDepartmentById(
  departmentId: string,
): Promise<Department> {
  const response = await fetch(`/api/departments/${departmentId}`);

  return parseClientResponse<Department>(response, "Erro ao buscar secretaria");
}

export async function createDepartment(
  data: CreateDepartmentData,
): Promise<Department> {
  const response = await fetch("/api/departments", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return parseClientResponse<Department>(
    response,
    "Erro ao cadastrar secretaria",
  );
}

export async function updateDepartment(
  departmentId: string,
  data: UpdateDepartmentData,
): Promise<Department> {
  const response = await fetch(`/api/departments/${departmentId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return parseClientResponse<Department>(
    response,
    "Erro ao atualizar secretaria",
  );
}

export async function updateDepartmentStatus(
  departmentId: string,
  isActive: boolean,
): Promise<Department> {
  return updateDepartment(departmentId, { isActive });
}
