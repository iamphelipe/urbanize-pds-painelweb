import type { ServiceRequestStatus } from "@/types/serviceRequest";
import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";

export interface AdminDashboardStats {
  totalUsers: number;
  totalManagers: number;
  totalMunicipalities: number;
  totalRequests: number;
  pendingRequests: number;
  completedRequests: number;
  canceledRequests: number;
}

export interface ManagerDashboardStats {
  totalRequests: number;
  statusBreakdown?: { status: ServiceRequestStatus; total: number }[];
  receivedRequests: number;
  pendingRequests: number;
  inProgressRequests: number;
  completedRequests: number;
  canceledRequests: number;
  categories: Array<{
    categoryName: string;
    total: number;
  }>;

  districts: {
    district: string;
    total: number;
  }[];

  latestRequests: {
    id: string;
    categoryId: string | null;
    categoryName: string;
    district: string;
    status: string;
    createdAt: string;
  }[];

  municipality: {
    name: string;
    state: string;
  };
}

export interface DepartmentDashboardStats {
  department: { id: string; name: string };
  totalRequests: number;
  forwardedToDepartment: number;
  assignedToExecutor: number;
  inProgress: number;
  waitingDepartmentValidation: number;
  completed: number;
  canceled: number;
  activeExecutors: number;
  latestRequests: ManagerDashboardStats["latestRequests"];
}

export interface ExecutorDashboardStats {
  totalAssigned: number;
  teamAssigned: number;
  inProgress: number;
  completed: number;
  latestRequests: {
    id: string;
    description: string;
    status: string;
    categoryId: string | null;
    categoryName: string;
    district: string;
    city: string;
    street: string;
    createdAt: string;
    updatedAt: string;
  }[];
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Erro na requisição");
  }

  return data;
}

export async function getAdminDashboardStats() {
  const response = await fetch("/api/dashboard/admin/stats");

  return handleResponse<AdminDashboardStats>(response);
}

export async function getManagerDashboardStats() {
  const response = await fetch("/api/dashboard/manager/stats");

  return handleResponse<ManagerDashboardStats>(response);
}

export async function getExecutorDashboardStats() {
  const response = await fetch("/api/dashboard/executor/stats");

  return handleResponse<ExecutorDashboardStats>(response);
}

export async function getDepartmentDashboardStats() {
  const response = await fetch("/api/dashboard/department/stats", {
    cache: "no-store",
  });

  return handleResponse<DepartmentDashboardStats>(response);
}
