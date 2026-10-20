import { NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";
import {
  uuidSchema,
  validateServiceRequestCompletionSchema,
  validationErrorResponse,
} from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const { id } = await params;

    if (!uuidSchema.safeParse(id).success) {
      return validationErrorResponse();
    }

    const rawBody = await request.json().catch(() => null);
    const body = validateServiceRequestCompletionSchema.safeParse(rawBody);

    if (!body.success) {
      return validationErrorResponse();
    }

    const response = await fetch(
      `${API_URL}/api/service-requests/${encodeURIComponent(id)}/validate-completion`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body.data),
      },
    );

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Erro ao validar conclusão da solicitação:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
