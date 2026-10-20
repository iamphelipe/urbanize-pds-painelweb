import { NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";

const API_URL = process.env.API_URL;

export async function PATCH() {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const response = await fetch(
      `${API_URL}/api/notifications/read-all`,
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
    console.error("Erro ao marcar notificações como lidas:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
