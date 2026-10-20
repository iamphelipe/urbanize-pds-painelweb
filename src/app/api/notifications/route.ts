import { NextResponse } from "next/server";

import { parseBackendResponse, requireAuthToken } from "@/lib/apiSecurity";

const API_URL = process.env.API_URL;

export async function GET(request: Request) {
  try {
    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const { searchParams } = new URL(request.url);
    const backendSearchParams = new URLSearchParams();

    for (const param of ["page", "limit", "unreadOnly"]) {
      const value = searchParams.get(param);

      if (value !== null) {
        backendSearchParams.set(param, value);
      }
    }

    const queryString = backendSearchParams.toString();

    const response = await fetch(
      `${API_URL}/api/notifications${queryString ? `?${queryString}` : ""}`,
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
    console.error("Erro ao listar notificações:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
