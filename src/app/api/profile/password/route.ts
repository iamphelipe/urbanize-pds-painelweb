import { NextRequest, NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";
import { changePasswordFormSchema } from "@/validators/profileValidator";

const API_URL = process.env.API_URL;

export async function PATCH(request: NextRequest) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const json = await request.json().catch(() => null);
    const body = changePasswordFormSchema.safeParse(json);

    if (!body.success) {
      return NextResponse.json(
        {
          message: "Dados inválidos",
          errors: body.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 },
      );
    }

    const response = await fetch(`${API_URL}/api/me/password`, {
      method: "PATCH",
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
    console.error("Erro ao alterar senha:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}