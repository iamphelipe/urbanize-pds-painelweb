import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";
import { parseClientResponse } from "@/lib/clientResponse";

import type { User } from "@/types/user";

export interface CreateDepartmentManagerData {
  name: string;
  email: string;
  password: string;
  phone?: string;
  cpf: string;
  birthDate?: string;
}

export async function createDepartmentManager(
  departmentId: string,
  data: CreateDepartmentManagerData,
): Promise<User> {
  const response = await fetch(
    `/api/departments/${encodeURIComponent(departmentId)}/managers`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  );

  return parseClientResponse<User>(
    response,
    "Erro ao cadastrar responsável de secretaria",
  );
}
