export type ServiceRequestStatus =
  | "RECEIVED"
  | "IN_ANALYSIS"
  | "FORWARDED_TO_DEPARTMENT"
  | "TEAM_ASSIGNED"
  | "ASSIGNED_TO_EXECUTOR"
  | "IN_PROGRESS"
  | "WAITING_DEPARTMENT_VALIDATION"
  | "COMPLETED"
  | "RETURNED"
  | "CANCELED";

export type ServiceRequestPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export interface ServiceRequestMapItem {
  id: string;
  latitude: number;
  longitude: number;
  status: ServiceRequestStatus;
  categoryId: string | null;
  categoryName: string;
  priority: ServiceRequestPriority;
  departmentId: string | null;
  department: {
    id: string;
    name: string;
  } | null;
  district: string;
  city: string;
  createdAt: string;
}

export type ServiceRequestCompletionStatus =
  "PENDING" | "APPROVED" | "REJECTED";

export interface ServiceRequestCompletionImage {
  id: string;
  completionId: string;
  imageUrl: string;
  createdAt: string;
}

export interface ServiceRequestCompletionExecutor {
  id: string;
  name: string;
  email?: string;
  phone?: string | null;
  role: string;
}

export interface ServiceRequestCompletion {
  id: string;
  serviceRequestId: string;
  executorId: string | null;
  submittedById?: string | null;
  responsibleSecretaryId?: string | null;
  origin?: "EXECUTOR" | "SECRETARY" | "THIRD_PARTY" | "SECRETARY_AND_THIRD_PARTY";
  approvalMethod?: "MANUAL_REVIEW" | "SECRETARY_DECLARATION";
  performedAt?: string | null;
  thirdPartyProviderId?: string | null;
  externalReference?: string | null;
  executionSnapshot?: {
    declaredBy?: { id: string; name: string; role: string };
    secretaryExecuted?: boolean;
    thirdParty?: { id: string; name: string; document?: string | null } | null;
    assignedExecutors?: { id: string; name: string; role: string }[];
  } | null;
  submittedBy?: { id: string; name: string; role: string } | null;
  responsibleSecretary?: { id: string; name: string; role: string } | null;
  note?: string | null;
  status?: ServiceRequestCompletionStatus;
  rejectionReason?: string | null;
  reviewedAt?: string | null;
  attemptNumber?: number;
  createdAt: string;
  images: ServiceRequestCompletionImage[];
  executor?: ServiceRequestCompletionExecutor | null;
  reviewedBy?: {
    id: string;
    name: string;
    role: string;
  } | null;
}

export interface ServiceRequest {
  id: string;
  description: string;
  latitude: number | string;
  longitude: number | string;
  categoryId: string | null;
  categoryName: string;
  status: ServiceRequestStatus;
  priority?: ServiceRequestPriority;
  municipalityId?: string;
  departmentId?: string | null;
  secretaryExecutorId?: string | null;
  secretaryExecutionStartedAt?: string | null;
  secretaryExecutor?: { id: string; name: string; role: string } | null;
  forwardedById?: string | null;
  forwardedAt?: string | null;
  returnedReason?: string | null;
  street: string;
  district: string;
  city: string;
  state: string;
  createdAt: string;
  updatedAt: string;

  executorId?: string | null;
  complement?: string | null;
  zipCode?: string | null;

  citizen?: {
    id?: string;
    name: string;
    email: string;
    phone?: string | null;
    role?: string;
  } | null;

  department?: {
    id: string;
    name: string;
    isActive: boolean;
  } | null;

  forwardedBy?: {
    id: string;
    name: string;
    role: string;
  } | null;

  executors?: Array<{
    id: string;
    serviceRequestId: string;
    executorId: string;
    assignedById: string;
    createdAt: string;
    executor: {
      id: string;
      name: string;
      email: string;
      phone?: string | null;
      role: string;
    };
    assignedBy: {
      id: string;
      name: string;
      email: string;
      role: string;
    };
  }>;

  images?: Array<{
    id: string;
    imageUrl: string;
  }>;

  completion?: ServiceRequestCompletion | null;
  completionAttempts?: ServiceRequestCompletion[];
}

export interface ThirdPartyProvider {
  id: string;
  name: string;
  document: string | null;
}

export interface ThirdPartyServiceHistoryItem {
  id: string;
  performedAt: string | null;
  createdAt: string;
  note: string | null;
  externalReference: string | null;
  serviceRequest: { id: string; categoryName: string; status: ServiceRequestStatus; department: { name: string } | null };
}

export interface ServiceRequestHistoryItem {
  id: string;
  oldStatus?: ServiceRequestStatus | null;
  newStatus?: ServiceRequestStatus;
  note?: string | null;
  description?: string;
  changedBy?: {
    id: string;
    name: string;
    email?: string;
    role: string;
  };
  createdAt: string;
}
