import { NextResponse } from "next/server";
import { parseBackendResponse, requireAuthToken, requireValidOrigin } from "@/lib/apiSecurity";
import {
  ACCESS_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
  ROLE_COOKIE_NAME,
  getRefreshTokenClearCookieOptions,
} from "@/lib/authCookies";

const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request, context: { params: Promise<{ step: string }> }) {
  const { step } = await context.params;
  if (step !== "request-code" && step !== "confirm") {
    return NextResponse.json({ message: "Operação indisponível" }, { status: 404, headers: noStore });
  }
  const originError = await requireValidOrigin();
  if (originError) return originError;
  const { token, response } = await requireAuthToken();
  if (response) return response;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ message: "Dados inválidos" }, { status: 400, headers: noStore });
  }

  try {
    const result = await fetch(`${process.env.API_URL}/api/me/staff-email-change/${step}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const response = NextResponse.json(await parseBackendResponse(result), { status: result.status, headers: noStore });
    if (step === "confirm" && result.ok) {
      response.cookies.delete(ACCESS_TOKEN_COOKIE_NAME);
      response.cookies.delete(ROLE_COOKIE_NAME);
      response.cookies.set(REFRESH_TOKEN_COOKIE_NAME, "", {
        ...getRefreshTokenClearCookieOptions(), maxAge: 0,
      });
    }
    return response;
  } catch {
    return NextResponse.json(
      { message: "O serviço demorou a responder. Aguarde um minuto e tente novamente." },
      { status: 504, headers: noStore },
    );
  }
}
