export type UserRole =
  | "ADMIN"
  | "MANAGER"
  | "DEPARTMENT_MANAGER"
  | "CITIZEN"
  | "EXECUTOR";

export interface Municipality {
  id: string;
  name: string;
  state: string;
  status: "ACTIVE" | "INACTIVE";
}

export interface Department {
  id: string;
  name: string;
  isActive: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  phone?: string | null;
  cpf?: string | null;
  birthDate?: string | null;
  municipalityId?: string | null;
  departmentId?: string | null;
  createdAt: string;
  updatedAt?: string;
  municipality?: Municipality | null;
  department?: Department | null;
}

export interface UsersResponse {
  data: User[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  confirmEmailChange?: true;
  phone?: string;
  birthDate?: string;
  municipalityId?: string | null;
}
