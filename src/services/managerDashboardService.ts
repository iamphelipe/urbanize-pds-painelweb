import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";

interface ManagerDashboardStats {
  totalRequests: number;
  receivedRequests: number;
  inProgressRequests: number;
  completedRequests: number;
  canceledRequests: number;
}

export async function getManagerDashboardStats(): Promise<ManagerDashboardStats> {
  const response = await fetch("/api/dashboard/manager/stats", {
    credentials: "include",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Erro ao buscar estatísticas");
  }

  return data;
}