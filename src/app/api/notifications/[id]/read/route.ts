import { NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";

const API_URL = process.env.API_URL;

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function PATCH(_request: Request, { params }: RouteParams) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { message: "Notificação inválida" },
        { status: 400 },
      );
    }

    const response = await fetch(
      `${API_URL}/api/notifications/${encodeURIComponent(id)}/read`,
      {
        method: "PATCH",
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
    console.error("Erro ao marcar notificação como lida:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
