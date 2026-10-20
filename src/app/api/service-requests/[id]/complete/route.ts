import { NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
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

    const userAgent = request.headers.get("user-agent") ?? "";
    const isMobileDevice =
      /android|iphone|ipad|ipod|mobile/i.test(userAgent);

    const formData = await request.formData().catch(() => null);

    if (!formData) {
      return validationErrorResponse();
    }

    if (formData.has("photos") && !isMobileDevice) {
      return NextResponse.json(
        {
          message:
            "Para anexar fotos da conclusão, use o celular e a câmera do dispositivo.",
        },
        { status: 403 },
      );
    }

    const response = await fetch(
      `${API_URL}/api/service-requests/${encodeURIComponent(id)}/complete`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      },
    );

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Erro ao concluir solicitação:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
