import { NextRequest, NextResponse } from "next/server";

import { parseBackendResponse, requireAuthToken, requireValidOrigin } from "@/lib/apiSecurity";
import { userStatusSchema, uuidSchema } from "@/validators/apiValidator";
const API_URL = process.env.API_URL

interface RouteParams {
  params: Promise<{
    userId: string;
  }>;
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteParams,
) {
  const originResponse = await requireValidOrigin();

  if (originResponse) return originResponse;

  const { token, response: authResponse } = await requireAuthToken();

  if (authResponse) return authResponse;

  const { userId } = await params;

  if (!uuidSchema.safeParse(userId).success) {
    return NextResponse.json({ message: "ID inválido" }, { status: 400 });
  }

  const body = userStatusSchema.safeParse(await request.json());

  if (!body.success) {
    return NextResponse.json({ message: "Dados inválidos" }, { status: 400 });
  }

  const response = await fetch(
    `${API_URL}/api/users/executors/${userId}/status`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body.data),
    },
  );

  const data = await parseBackendResponse(response);

  return NextResponse.json(data, {
    status: response.status,
  });
}
