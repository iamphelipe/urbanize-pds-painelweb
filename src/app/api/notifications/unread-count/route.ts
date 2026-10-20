import { NextResponse } from "next/server";

import { parseBackendResponse, requireAuthToken } from "@/lib/apiSecurity";

const API_URL = process.env.API_URL;

export async function GET() {
  try {
    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const response = await fetch(
      `${API_URL}/api/notifications/unread-count`,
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
    console.error("Erro ao consultar contador de notificações:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
