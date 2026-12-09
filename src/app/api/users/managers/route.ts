import { NextRequest, NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";
import { managerCreateSchema } from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

const invalidFieldMessages: Readonly<Record<string, string>> = {
  name: "Informe um nome válido, com 3 a 120 caracteres.",
  email: "Informe um e-mail válido.",
  password: "Informe uma senha com pelo menos 15 caracteres e até 72 bytes.",
  phone: "Informe um telefone válido ou deixe o campo em branco.",
  cpf: "Informe um CPF válido.",
  birthDate: "Informe uma data de nascimento válida ou deixe o campo em branco.",
  municipalityId: "Selecione novamente uma prefeitura ativa.",
};

export async function POST(request: NextRequest) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const rawBody = await request.json().catch(() => null);
    const body = managerCreateSchema.safeParse(rawBody);

    if (!body.success) {
      const fields = new Set(body.error.issues.map(({ path }) => path[0]));
      const errors = Array.from(fields).flatMap((field) => {
        if (typeof field !== "string" || !Object.hasOwn(invalidFieldMessages, field)) {
          return [];
        }
        return [{ field, message: invalidFieldMessages[field] }];
      });
      return NextResponse.json(
        {
          message: errors[0]?.message ?? "O formulário enviou dados inesperados. Atualize a página e tente novamente.",
          errors,
        },
        { status: 400 },
      );
    }

    const response = await fetch(`${API_URL}/api/users/managers`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body.data),
    });

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Erro ao criar gestor:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
