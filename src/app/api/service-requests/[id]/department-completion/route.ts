import { NextResponse } from "next/server";
import { parseBackendResponse, requireAuthToken, requireValidOrigin } from "@/lib/apiSecurity";
import { uuidSchema, validationErrorResponse } from "@/validators/apiValidator";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const originResponse = await requireValidOrigin();
    if (originResponse) return originResponse;
    const { token, response: authResponse } = await requireAuthToken();
    if (authResponse) return authResponse;
    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) return validationErrorResponse();
    const body = await request.formData().catch(() => null);
    if (!body) return validationErrorResponse();
    const response = await fetch(`${process.env.API_URL}/api/service-requests/${encodeURIComponent(id)}/department-completion`, {
      method: "PATCH", headers: { Authorization: `Bearer ${token}` }, body,
    });
    return NextResponse.json(await parseBackendResponse(response), { status: response.status });
  } catch {
    return NextResponse.json({ message: "Erro ao registrar conclusão" }, { status: 500 });
  }
}
