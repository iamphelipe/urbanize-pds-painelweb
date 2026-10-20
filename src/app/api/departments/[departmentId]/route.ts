import { NextRequest, NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";
import {
  departmentUpdateSchema,
  uuidSchema,
  validationErrorResponse,
} from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

interface Params {
  params: Promise<{
    departmentId: string;
  }>;
}

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const { departmentId } = await params;

    if (!uuidSchema.safeParse(departmentId).success) {
      return NextResponse.json(
        { message: "ID da secretaria inválido" },
        { status: 400 },
      );
    }

    const response = await fetch(
      `${API_URL}/api/departments/${departmentId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Erro ao buscar secretaria:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const { departmentId } = await params;

    if (!uuidSchema.safeParse(departmentId).success) {
      return NextResponse.json(
        { message: "ID da secretaria inválido" },
        { status: 400 },
      );
    }

    const rawBody = await request.json().catch(() => null);
    const body = departmentUpdateSchema.safeParse(rawBody);

    if (!body.success) {
      return validationErrorResponse();
    }

    const response = await fetch(
      `${API_URL}/api/departments/${departmentId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body.data),
      },
    );

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Erro ao atualizar secretaria:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
