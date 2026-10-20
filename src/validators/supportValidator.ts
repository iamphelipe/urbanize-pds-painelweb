import { z } from "zod";

export const supportTicketStatuses = [
  "NEW",
  "IN_PROGRESS",
  "WAITING_CITIZEN",
  "RESOLVED",
  "CLOSED",
  "CANCELED",
] as const;

export const supportTicketScopes = [
  "PLATFORM",
  "MUNICIPAL_SERVICE",
] as const;

export const supportTicketCategories = [
  "ACCOUNT_ACCESS",
  "ACCOUNT_DATA",
  "TECHNICAL_ERROR",
  "SERVICE_REQUEST_DELAY",
  "SERVICE_REQUEST_EXECUTION",
  "SERVICE_REQUEST_RESULT",
  "MUNICIPAL_GENERAL",
  "OTHER",
] as const;

export const supportTicketOwnerTypes = [
  "ADMIN",
  "MUNICIPALITY",
  "DEPARTMENT",
] as const;

export const supportListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(supportTicketStatuses).optional(),
  scope: z.enum(supportTicketScopes).optional(),
  category: z.enum(supportTicketCategories).optional(),
  search: z.string().trim().max(80).optional(),
  mine: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

export const supportMessageListQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const supportMessagePayloadSchema = z
  .object({
    content: z.string().trim().min(5).max(4000),
    visibility: z.enum(["PUBLIC", "INTERNAL"]).default("PUBLIC"),
    clientMessageId: z.string().uuid().optional(),
  })
  .strict();

export const supportStatusPayloadSchema = z
  .object({
    status: z.enum(supportTicketStatuses),
  })
  .strict();

export const supportTransferPayloadSchema = z
  .object({
    targetOwnerType: z.enum(supportTicketOwnerTypes),
    departmentId: z.string().uuid().optional(),
    reason: z.string().trim().min(10).max(500),
  })
  .strict()
  .superRefine((data, context) => {
    if (data.targetOwnerType === "DEPARTMENT" && !data.departmentId) {
      context.addIssue({
        code: "custom",
        path: ["departmentId"],
        message: "Selecione a Secretaria de destino",
      });
    }

    if (data.targetOwnerType !== "DEPARTMENT" && data.departmentId) {
      context.addIssue({
        code: "custom",
        path: ["departmentId"],
        message: "Secretaria inválida para este destino",
      });
    }
  });
