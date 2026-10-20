import { NextRequest, NextResponse } from "next/server";

import { parseBackendResponse, requireAuthToken, requireValidOrigin } from "@/lib/apiSecurity";
import { municipalityPayloadSchema, uuidSchema } from "@/validators/apiValidator";

const API_URL = process.env.API_URL

interface Params {
  params: Promise<{
    municipalityId: string;
  }>;
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } = await requireAuthToken();
    const { municipalityId } = await params;

    if (authResponse) return authResponse;

    if (!uuidSchema.safeParse(municipalityId).success) {
      return NextResponse.json({ message: "ID inválido" }, { status: 400 });
    }

    const body = municipalityPayloadSchema.safeParse(await request.json());

    if (!body.success) {
      return NextResponse.json({ message: "Dados inválidos" }, { status: 400 });
    }

    const response = await fetch(
      `${API_URL}/api/municipalities/${municipalityId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body.data),
      },
    );

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Erro ao atualizar município:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
