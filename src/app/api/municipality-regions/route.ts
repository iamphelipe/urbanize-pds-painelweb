import { NextRequest, NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";
import {
  municipalityRegionCreateSchema,
  municipalityRegionListQuerySchema,
  validationErrorResponse,
} from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

export async function GET(request: NextRequest) {
  try {
    const { token, response: authResponse } =
      await requireAuthToken();

    if (authResponse) return authResponse;

    const query = municipalityRegionListQuerySchema.safeParse(
      Object.fromEntries(
        request.nextUrl.searchParams.entries(),
      ),
    );

    if (!query.success) {
      return validationErrorResponse();
    }

    const searchParams = new URLSearchParams({
      page: String(query.data.page),
      limit: String(query.data.limit),
    });

    if (query.data.search) {
      searchParams.set("search", query.data.search);
    }

    if (query.data.isActive !== undefined) {
      searchParams.set(
        "isActive",
        String(query.data.isActive),
      );
    }

    const response = await fetch(
      `${API_URL}/api/municipality-regions?${searchParams.toString()}`,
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
    console.error("Erro ao listar distritos:", error);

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

    const { token, response: authResponse } =
      await requireAuthToken();

    if (authResponse) return authResponse;

    const rawBody = await request.json().catch(() => null);

    const body =
      municipalityRegionCreateSchema.safeParse(rawBody);

    if (!body.success) {
      return validationErrorResponse();
    }

    const response = await fetch(
      `${API_URL}/api/municipality-regions`,
      {
        method: "POST",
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
    console.error("Erro ao criar distrito:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
