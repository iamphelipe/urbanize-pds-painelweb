import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { parseBackendResponse, requireValidOrigin } from "@/lib/apiSecurity";
import { TEMPORARY_PASSWORD_COOKIE, temporaryPasswordCookieOptions } from "@/lib/authCookies";

export async function POST(request: Request) {
  const invalid = await requireValidOrigin();
  if (invalid) return invalid;
  const store = await cookies();
  const ticket = store.get(TEMPORARY_PASSWORD_COOKIE)?.value;
  if (!ticket) return NextResponse.json({ message: "Troca de senha expirada. Entre novamente." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (typeof body?.newPassword !== "string" || typeof body?.confirmPassword !== "string" ||
    body.newPassword.length > 256 || body.confirmPassword.length > 256) {
    return NextResponse.json({ message: "Informe e confirme a nova senha." }, { status: 400 });
  }

  try {
    const response = await fetch(`${process.env.API_URL}/api/auth/temporary-password/change`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ ticket, newPassword: body.newPassword, confirmPassword: body.confirmPassword }),
    });
    if (response.ok || response.status === 401) {
      store.set(TEMPORARY_PASSWORD_COOKIE, "", { ...temporaryPasswordCookieOptions, maxAge: 0 });
    }
    return NextResponse.json(await parseBackendResponse(response), {
      status: response.status, headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ message: "Não foi possível trocar a senha agora." }, { status: 502 });
  }
}
