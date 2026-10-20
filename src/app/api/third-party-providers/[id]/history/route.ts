import { NextResponse } from "next/server";
import { parseBackendResponse, requireAuthToken } from "@/lib/apiSecurity";
import { uuidSchema, validationErrorResponse } from "@/validators/apiValidator";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { token, response: authResponse } = await requireAuthToken();
    if (authResponse) return authResponse;
    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) return validationErrorResponse();
    const response = await fetch(`${process.env.API_URL}/api/third-party-providers/${encodeURIComponent(id)}/history`, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    return NextResponse.json(await parseBackendResponse(response), { status: response.status });
  } catch {
    return NextResponse.json({ message: "Erro ao consultar histórico" }, { status: 500 });
  }
}
