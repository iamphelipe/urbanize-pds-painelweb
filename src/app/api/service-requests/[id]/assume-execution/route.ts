import { NextResponse } from "next/server";
import { parseBackendResponse, requireAuthToken, requireValidOrigin } from "@/lib/apiSecurity";
import { uuidSchema, validationErrorResponse } from "@/validators/apiValidator";

export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const originResponse = await requireValidOrigin();
    if (originResponse) return originResponse;
    const { token, response: authResponse } = await requireAuthToken();
    if (authResponse) return authResponse;
    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) return validationErrorResponse();
    const response = await fetch(`${process.env.API_URL}/api/service-requests/${encodeURIComponent(id)}/assume-execution`, {
      method: "PATCH", headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.json(await parseBackendResponse(response), { status: response.status });
  } catch {
    return NextResponse.json({ message: "Erro ao assumir execução" }, { status: 500 });
  }
}
