import { NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
} from "@/lib/apiSecurity";
import {
  uuidSchema,
  validationErrorResponse,
} from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const { id } = await params;

    if (!uuidSchema.safeParse(id).success) {
      return validationErrorResponse();
    }

    const response = await fetch(
      `${API_URL}/api/service-requests/${encodeURIComponent(id)}/history`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Erro ao consultar histórico da solicitação:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
