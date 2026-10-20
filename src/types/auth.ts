export type UserRole =
  | "ADMIN"
  | "MANAGER"
  | "DEPARTMENT_MANAGER"
  | "CITIZEN"
  | "EXECUTOR";

export interface DepartmentSummary {
  id: string;
  name: string;
  isActive: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  municipalityId: string | null;
  departmentId: string | null;
  department: DepartmentSummary | null;
}

export interface LoginResponse {
  user: User;
}
