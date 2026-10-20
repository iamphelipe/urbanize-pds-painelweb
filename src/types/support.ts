import type { UserRole } from "@/types/auth";

export type SupportTicketScope = "PLATFORM" | "MUNICIPAL_SERVICE";

export type SupportTicketCategory =
  | "ACCOUNT_ACCESS"
  | "ACCOUNT_DATA"
  | "TECHNICAL_ERROR"
  | "SERVICE_REQUEST_DELAY"
  | "SERVICE_REQUEST_EXECUTION"
  | "SERVICE_REQUEST_RESULT"
  | "MUNICIPAL_GENERAL"
  | "OTHER";

export type SupportTicketStatus =
  | "NEW"
  | "IN_PROGRESS"
  | "WAITING_CITIZEN"
  | "RESOLVED"
  | "CLOSED"
  | "CANCELED";

export type SupportTicketOwnerType =
  | "ADMIN"
  | "MUNICIPALITY"
  | "DEPARTMENT";

export type SupportMessageVisibility = "PUBLIC" | "INTERNAL";
export type SupportMessageType = "USER" | "SYSTEM";

export interface SupportMessageSender {
  id?: string;
  name?: string;
  role: UserRole | null;
  displayName: string;
}

export interface SupportMessage {
  id: string;
  ticketId: string;
  content: string;
  visibility: SupportMessageVisibility;
  type: SupportMessageType;
  clientMessageId?: string;
  createdAt: string;
  sender: SupportMessageSender;
}

export interface SupportTicket {
  id: string;
  protocol: string;
  scope: SupportTicketScope;
  category: SupportTicketCategory;
  status: SupportTicketStatus;
  ownerType: SupportTicketOwnerType;
  municipality: {
    id: string;
    name: string;
    state: string;
  } | null;
  department: {
    id: string;
    name: string;
    isActive?: boolean;
  } | null;
  serviceRequest: {
    id: string;
    status: string;
    categoryName: string;
    description: string;
  } | null;
  citizen?: {
    id: string;
    name: string;
  };
  assignedTo?: {
    id: string;
    name: string;
    role: UserRole;
    isActive: boolean;
    accountStatus: "ACTIVE" | "DELETION_PENDING";
    municipalityId: string | null;
    departmentId: string | null;
  } | null;
  responsibleLabel: string;
  unreadCount?: number;
  lastMessage?: SupportMessage;
  lastMessageAt: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  closedAt: string | null;
  canceledAt: string | null;
  transfers?: SupportTicketTransfer[];
  events?: SupportTicketEvent[];
}

export interface SupportTicketTransfer {
  id: string;
  fromOwnerType: SupportTicketOwnerType;
  fromDepartmentId: string | null;
  toOwnerType: SupportTicketOwnerType;
  toDepartmentId: string | null;
  reason: string;
  createdAt: string;
  transferredBy: {
    id: string;
    name: string;
    role: UserRole;
  };
}

export interface SupportTicketEvent {
  id: string;
  type: "CREATED" | "CLAIMED" | "STATUS_CHANGED" | "TRANSFERRED";
  fromStatus: SupportTicketStatus | null;
  toStatus: SupportTicketStatus | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    role: UserRole;
  } | null;
}

export interface SupportTicketPage {
  data: SupportTicket[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SupportMessagePage {
  data: SupportMessage[];
  meta: {
    nextCursor?: string;
    hasMore: boolean;
  };
}

export interface SupportTicketEventPayload {
  id: string;
  protocol?: string;
  status?: SupportTicketStatus;
  ownerType: SupportTicketOwnerType;
  municipalityId?: string | null;
  departmentId?: string | null;
  responsibleLabel?: string;
  lastMessageAt?: string;
  updatedAt?: string;
}

export interface SupportTypingPayload {
  ticketId: string;
  role: UserRole;
  displayName: string;
}

export interface SupportReadPayload {
  ticketId: string;
  readerRole: UserRole;
  lastReadAt: string;
}

export interface SupportRealtimeSession {
  token: string;
  expiresInSeconds: number;
  realtimeUrl: string;
}

export interface SupportSocketError {
  statusCode: number;
  message: string;
  issues?: Array<{
    field: string;
    message: string;
  }>;
}

export type SupportSocketAck<T> =
  | { ok: true; data: T }
  | { ok: false; error: SupportSocketError };
