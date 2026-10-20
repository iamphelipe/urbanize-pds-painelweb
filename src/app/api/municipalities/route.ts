import { NextRequest, NextResponse } from "next/server";

import { parseBackendResponse, requireAuthToken, requireValidOrigin } from "@/lib/apiSecurity";
import { municipalityCreateSchema } from "@/validators/apiValidator";

const API_URL = process.env.API_URL

export async function GET(request: NextRequest) {
  try {
    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const { searchParams } = new URL(request.url);
    const query = searchParams.toString();

    const response = await fetch(
      `${API_URL}/api/municipalities${query ? `?${query}` : ""}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Erro ao listar municípios:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const body = municipalityCreateSchema.safeParse(await request.json());

    if (!body.success) {
      return NextResponse.json({ message: "Dados inválidos" }, { status: 400 });
    }

    const response = await fetch(`${API_URL}/api/municipalities`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body.data),
    });

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Erro ao criar município:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
