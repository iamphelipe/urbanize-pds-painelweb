import { NextRequest, NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";
import {
  managerCreateSchema,
  validationErrorResponse,
} from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

export async function POST(request: NextRequest) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const rawBody = await request.json().catch(() => null);
    const body = managerCreateSchema.safeParse(rawBody);

    if (!body.success) {
      return validationErrorResponse();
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
