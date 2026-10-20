import { z } from "zod";

const getUtf8ByteLength = (value: string) =>
  new TextEncoder().encode(value).length;

const recoveryEmailSchema = z
  .string()
  .trim()
  .email("Informe um e-mail válido")
  .max(180, "E-mail muito longo")
  .transform((value) => value.toLowerCase());

const newPasswordSchema = z
  .string()
  .min(15, "A nova senha deve ter pelo menos 15 caracteres")
  .refine((value) => getUtf8ByteLength(value) <= 72, {
    message: "A nova senha deve ter no máximo 72 bytes em UTF-8",
  })
  .regex(/[A-Za-z]/, "Inclua pelo menos uma letra")
  .regex(/[0-9]/, "Inclua pelo menos um número")
  .regex(/[^A-Za-z0-9]/, "Inclua pelo menos um caractere especial");

export const passwordRecoveryRequestFormSchema = z
  .object({
    email: recoveryEmailSchema,
  })
  .strict();

export const passwordRecoveryVerifyFormSchema = z
  .object({
    email: recoveryEmailSchema,
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Informe o código de 6 dígitos"),
  })
  .strict();

export const passwordRecoveryResetFormSchema = z
  .object({
    newPassword: newPasswordSchema,
    confirmPassword: z.string().min(1, "Confirme a nova senha"),
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
  });

export type PasswordRecoveryRequestFormData = z.infer<
  typeof passwordRecoveryRequestFormSchema
>;

export type PasswordRecoveryVerifyFormData = z.infer<
  typeof passwordRecoveryVerifyFormSchema
>;

export type PasswordRecoveryResetFormData = z.infer<
  typeof passwordRecoveryResetFormSchema
>;
