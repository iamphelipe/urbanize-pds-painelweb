import { NextResponse } from "next/server";

import { parseBackendResponse, requireAuthToken } from "@/lib/apiSecurity";

const API_URL = process.env.API_URL

export async function GET() {
  try {
    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const response = await fetch(`${API_URL}/api/dashboard/admin/stats`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Erro ao buscar estatísticas do dashboard:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
