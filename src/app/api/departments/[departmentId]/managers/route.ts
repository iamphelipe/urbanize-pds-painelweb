import { NextRequest, NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";
import {
  departmentManagerCreateSchema,
  uuidSchema,
  validationErrorResponse,
} from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

interface Params {
  params: Promise<{
    departmentId: string;
  }>;
}

export async function POST(request: NextRequest, { params }: Params) {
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
    const body = departmentManagerCreateSchema.safeParse(rawBody);

    if (!body.success) {
      return validationErrorResponse();
    }

    const response = await fetch(
      `${API_URL}/api/departments/${departmentId}/managers`,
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

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Erro ao cadastrar responsável de secretaria:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
