import type { UserRole } from "@/types/auth";

export const PANEL_USER_ROLES = [
  "ADMIN",
  "MANAGER",
  "DEPARTMENT_MANAGER",
  "EXECUTOR",
] as const satisfies readonly UserRole[];

export type PanelUserRole = (typeof PANEL_USER_ROLES)[number];

export function isPanelUserRole(role: unknown): role is PanelUserRole {
  return (
    typeof role === "string" &&
    PANEL_USER_ROLES.some((allowedRole) => allowedRole === role)
  );
}