import { z } from "zod";

function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}

export const profileFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Informe um nome com pelo menos 3 caracteres")
      .max(120, "O nome deve ter no máximo 120 caracteres"),
    phone: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === "" ||
          onlyDigits(value).length === 10 ||
          onlyDigits(value).length === 11,
        "Informe um telefone válido com DDD",
      ),
    birthDate: z
      .string()
      .refine(
        (value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value),
        "Informe uma data de nascimento válida",
      ),
  })
  .strict();

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, "Informe sua senha atual").max(72),
    newPassword: z
      .string()
      .min(15, "A nova senha deve ter pelo menos 15 caracteres")
      .max(72, "A nova senha deve ter no máximo 72 caracteres")
      .regex(/[A-Za-z]/, "Inclua pelo menos uma letra")
      .regex(/[0-9]/, "Inclua pelo menos um número")
      .regex(/[^A-Za-z0-9]/, "Inclua pelo menos um caractere especial"),
    confirmNewPassword: z.string().min(1, "Confirme a nova senha").max(72),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "As senhas não coincidem",
    path: ["confirmNewPassword"],
  });

export type ProfileFormValues = z.infer<typeof profileFormSchema>;
export type ChangePasswordFormValues = z.infer<
  typeof changePasswordFormSchema
>;