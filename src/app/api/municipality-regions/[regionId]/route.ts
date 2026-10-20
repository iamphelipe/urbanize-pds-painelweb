import { NextRequest, NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";
import {
  municipalityRegionUpdateSchema,
  uuidSchema,
  validationErrorResponse,
} from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

interface Params {
  params: Promise<{
    regionId: string;
  }>;
}

export async function GET(
  _request: NextRequest,
  { params }: Params,
) {
  try {
    const { token, response: authResponse } =
      await requireAuthToken();

    if (authResponse) return authResponse;

    const { regionId } = await params;

    if (!uuidSchema.safeParse(regionId).success) {
      return NextResponse.json(
        { message: "ID do distrito inválido" },
        { status: 400 },
      );
    }

    const response = await fetch(
      `${API_URL}/api/municipality-regions/${regionId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Erro ao buscar distrito:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: Params,
) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } =
      await requireAuthToken();

    if (authResponse) return authResponse;

    const { regionId } = await params;

    if (!uuidSchema.safeParse(regionId).success) {
      return NextResponse.json(
        { message: "ID do distrito inválido" },
        { status: 400 },
      );
    }

    const rawBody = await request.json().catch(() => null);

    const body =
      municipalityRegionUpdateSchema.safeParse(rawBody);

    if (!body.success) {
      return validationErrorResponse();
    }

    const response = await fetch(
      `${API_URL}/api/municipality-regions/${regionId}`,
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
    console.error("Erro ao atualizar distrito:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
