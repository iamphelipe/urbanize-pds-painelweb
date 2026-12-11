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
  municipality?: { name: string; state: string } | null;
  departmentId: string | null;
  department: DepartmentSummary | null;
}

export type LoginResponse = { user: User; passwordChangeRequired?: false } | { passwordChangeRequired: true };
