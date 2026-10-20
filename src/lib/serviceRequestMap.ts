import type {
  ServiceRequestPriority,
  ServiceRequestStatus,
} from "@/types/serviceRequest";

export const serviceRequestMapStatusColors: Record<
  ServiceRequestStatus,
  string
> = {
  RECEIVED: "#64748b",
  IN_ANALYSIS: "#a855f7",
  FORWARDED_TO_DEPARTMENT: "#f59e0b",
  TEAM_ASSIGNED: "#8b5cf6",
  ASSIGNED_TO_EXECUTOR: "#6366f1",
  IN_PROGRESS: "#3b82f6",
  WAITING_DEPARTMENT_VALIDATION: "#06b6d4",
  COMPLETED: "#10b981",
  RETURNED: "#f97316",
  CANCELED: "#ef4444",
};

export const serviceRequestPriorityLabels: Record<
  ServiceRequestPriority,
  string
> = {
  LOW: "Baixa",
  NORMAL: "Normal",
  HIGH: "Alta",
  URGENT: "Urgente",
};
