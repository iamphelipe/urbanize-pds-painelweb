import { z } from "zod";
import { BRAZILIAN_STATES } from "../constants/brazilianStates";
import { isValidCpf } from "../lib/cpf";
import { birthDateSchema } from "./birthDateValidator";

const municipalityStateSchema = z.string().trim().toUpperCase().pipe(
  z.enum(BRAZILIAN_STATES, {
    error: "UF inválida. Selecione um estado brasileiro ou o Distrito Federal.",
  }),
);

export const uuidSchema = z.string().uuid();

const mediaPathPattern =
  /^\/uploads\/(?:service-request-completions\/)?[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp)$/i;

export const mediaPathSchema = z.string().max(300).regex(mediaPathPattern);

export const userRoleSchema = z.enum([
  "ADMIN",
  "MANAGER",
  "DEPARTMENT_MANAGER",
  "CITIZEN",
  "EXECUTOR",
]);

export const userStatusSchema = z.object({
  isActive: z.boolean(),
});

export const userRoleUpdateSchema = z.object({
  role: userRoleSchema,
});

const digits = (value: string) => value.replace(/\D/g, "");

const getUtf8ByteLength = (value: string) =>
  new TextEncoder().encode(value).length;

export const loginPayloadSchema = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(6).max(128),
});

export const passwordRecoveryRequestPayloadSchema = z
  .object({
    email: z.string().trim().email().max(180).toLowerCase(),
  })
  .strict();

export const passwordRecoveryVerifyPayloadSchema = z
  .object({
    email: z.string().trim().email().max(180).toLowerCase(),
    code: z.string().trim().regex(/^\d{6}$/),
  })
  .strict();

export const passwordRecoveryResetPayloadSchema = z
  .object({
    resetToken: z.string().trim().regex(/^[a-f0-9]{64}$/),
    newPassword: z.string().min(1).max(128),
    confirmPassword: z.string().min(1).max(128),
  })
  .strict();

export const accountReactivationPayloadSchema = z
  .object({
    token: z
      .string()
      .trim()
      .regex(/^[a-f0-9]{64}$/),
  })
  .strict();

export const userUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email("Informe um e-mail válido.").max(180).toLowerCase().optional(),
  confirmEmailChange: z.literal(true).optional(),
  phone: z
    .string()
    .transform(digits)
    .pipe(z.string().min(10).max(11))
    .optional(),
  birthDate: birthDateSchema.optional(),
  municipalityId: z.string().uuid().nullable().optional(),
});

export const municipalityCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  state: municipalityStateSchema,
});

export const municipalityPayloadSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    state: municipalityStateSchema.optional(),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  })
  .refine((data) => data.name || data.state || data.status, {
    message: "Informe ao menos um campo para atualizar.",
  });

const municipalityRegionNameSchema =
  z.string().trim().min(2).max(120);

export const municipalityRegionCreateSchema = z
  .object({
    name: municipalityRegionNameSchema,
  })
  .strict();

export const municipalityRegionUpdateSchema = z
  .object({
    name: municipalityRegionNameSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualizar.",
  });

export const municipalityRegionListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(120).optional(),
    isActive: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
  })
  .strict();

const departmentCategorySchema = z
  .object({
    id: uuidSchema.optional(),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const departmentCreateSchema = z
  .object({
    municipalityId: uuidSchema.optional(),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500).optional(),
    categories: z.array(departmentCategorySchema).max(50).optional(),
  })
  .strict();

export const departmentUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    isActive: z.boolean().optional(),
    categories: z.array(departmentCategorySchema).max(50).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualizar.",
  });

export const departmentListQuerySchema = z.object({
  municipalityId: uuidSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(120).optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

export const departmentManagerCreateSchema = z
  .object({
    name: z.string().trim().min(3, "O nome deve ter pelo menos 3 caracteres.").max(120),
    email: z.string().trim().email().max(180).toLowerCase(),
    password: z
      .string()
      .refine((value) => Array.from(value).length >= 15, {
        message: "Senha deve ter no mínimo 15 caracteres.",
      })
      .refine((value) => getUtf8ByteLength(value) <= 72, {
        message: "Senha deve ter no máximo 72 bytes em UTF-8.",
      }),
    phone: z.string().transform(digits).pipe(z.string().max(20)).optional(),
    cpf: z.string().trim()
      .regex(/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/, { error: "CPF inválido", abort: true })
      .transform(digits)
      .refine(isValidCpf, "CPF inválido"),
    birthDate: birthDateSchema.optional(),
  })
  .strict();

export const managerCreateSchema = departmentManagerCreateSchema
  .extend({
    municipalityId: uuidSchema,
  })
  .strict();

export const executorCreateSchema = departmentManagerCreateSchema.extend({ departmentId: uuidSchema.optional() });
export const executorListQuerySchema = departmentListQuerySchema;

export const serviceRequestStatusSchema = z
  .object({
    status: z.enum([
      "RECEIVED",
      "IN_ANALYSIS",
      "FORWARDED_TO_DEPARTMENT",
      "TEAM_ASSIGNED",
      "ASSIGNED_TO_EXECUTOR",
      "IN_PROGRESS",
      "WAITING_DEPARTMENT_VALIDATION",
      "COMPLETED",
      "RETURNED",
      "CANCELED",
    ]),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const serviceRequestMapQuerySchema = z
  .object({
    status: z
      .enum([
        "RECEIVED",
        "IN_ANALYSIS",
        "FORWARDED_TO_DEPARTMENT",
        "TEAM_ASSIGNED",
        "ASSIGNED_TO_EXECUTOR",
        "IN_PROGRESS",
        "WAITING_DEPARTMENT_VALIDATION",
        "COMPLETED",
        "RETURNED",
        "CANCELED",
      ])
      .optional(),
    categoryId: z.union([uuidSchema, z.literal("OTHER")]).optional(),
    city: z.string().trim().max(120).optional(),
  })
  .strict();

export const serviceRequestPrioritySchema = z
  .object({
    priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]),
  })
  .strict();

export const assignServiceRequestExecutorsSchema = z
  .object({
    executorIds: z
      .array(uuidSchema)
      .min(1)
      .refine(
        (executorIds) => new Set(executorIds).size === executorIds.length,
      ),
  })
  .strict();

export const forwardServiceRequestSchema = z
  .object({
    departmentId: uuidSchema,
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const validateServiceRequestCompletionSchema = z
  .object({
    note: z.string().trim().max(500, "Observação muito longa").optional(),
  })
  .strict();

export const rejectServiceRequestCompletionSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(10, "O motivo da rejeição deve ter no mínimo 10 caracteres")
      .max(500, "O motivo da rejeição deve ter no máximo 500 caracteres"),
  })
  .strict();

export function validationErrorResponse() {
  return Response.json({ message: "Dados inválidos" }, { status: 400 });
}

export const returnServiceRequestToManagerSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(10, "O motivo da devolução deve ter no mínimo 10 caracteres")
      .max(500, "O motivo da devolução deve ter no máximo 500 caracteres"),
  })
  .strict();
