import type { PanelUserRole } from "./authRoles";

// Only local request detail routes may survive the login redirect.
// Do not accept arbitrary return URLs supplied through the query string.
export function getDemandEmailReturnPath(value: string | null, role?: PanelUserRole): string | null {
  if (!value) return null;
  const match = /^\/dashboard\/(requests|assigned-requests)\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.exec(value);
  if (!match) return null;
  if (role && match[1] !== (role === "EXECUTOR" ? "assigned-requests" : "requests")) return null;
  return value;
}
