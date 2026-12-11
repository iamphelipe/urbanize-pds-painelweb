import { NextResponse } from "next/server";
import { parseBackendResponse, requireAuthToken } from "@/lib/apiSecurity";
import { uuidSchema, validationErrorResponse } from "@/validators/apiValidator";

export async function GET(_request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { token, response } = await requireAuthToken();
  if (response) return response;
  const { userId } = await params;
  if (!uuidSchema.safeParse(userId).success) return validationErrorResponse();
  try {
    const upstream = await fetch(`${process.env.API_URL}/api/users/${userId}/address`, {
      cache: "no-store", headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.json(await parseBackendResponse(upstream), {
      status: upstream.status, headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ message: "Não foi possível carregar o endereço." }, { status: 502 });
  }
}
