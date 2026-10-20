import type { PanelUserRole } from "@/lib/authRoles";

export type ProfileRole = PanelUserRole;

export interface ProfileMunicipality {
  id: string;
  name: string;
  state: string;
  status: "ACTIVE" | "INACTIVE";
}

export interface ProfileDepartment {
  id: string;
  name: string;
  isActive: boolean;
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  cpf: string | null;
  birthDate: string | null;
  role: ProfileRole;
  isActive: boolean;
  municipalityId: string | null;
  departmentId: string | null;
  createdAt: string;
  updatedAt: string;
  municipality: ProfileMunicipality | null;
  department: ProfileDepartment | null;
}

export interface ProfileResponse {
  user: Profile;
}

export interface UpdateProfilePayload {
  name: string;
  phone: string | null;
  birthDate: string | null;
}

export interface UpdateProfileResponse {
  message: string;
  user: Profile;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface MessageResponse {
  message: string;
}
