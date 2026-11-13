import { NextRequest, NextResponse } from "next/server";

import { parseBackendResponse, requireAuthToken, requireValidOrigin } from "@/lib/apiSecurity";
import { userUpdateSchema, uuidSchema } from "@/validators/apiValidator";

const API_URL = process.env.API_URL

interface Params {
  params: Promise<{
    userId: string;
  }>;
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } = await requireAuthToken();
    const { userId } = await params;

    if (authResponse) return authResponse;

    if (!uuidSchema.safeParse(userId).success) {
      return NextResponse.json({ message: "ID inválido" }, { status: 400 });
    }

    const body = userUpdateSchema.safeParse(await request.json());

    if (!body.success) {
      return NextResponse.json({
        message: body.error.issues[0]?.message ?? "Dados inválidos",
        errors: body.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
      }, { status: 400 });
    }

    const response = await fetch(`${API_URL}/api/users/${userId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body.data),
    });

    const data = await parseBackendResponse(response);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Erro ao atualizar usuário:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
