import { NextResponse } from "next/server";
import { parseBackendResponse, requireAuthToken, requireValidOrigin } from "@/lib/apiSecurity";

export async function abuseReportProxy(request: Request, path: string) {
  if (request.method === "POST") {
    const invalidOrigin = await requireValidOrigin();
    if (invalidOrigin) return invalidOrigin;
  }
  const { token, response } = await requireAuthToken();
  if (response) return response;

  const body = request.method === "POST" ? await request.json().catch(() => null) : undefined;
  if (request.method === "POST" && !body) {
    return NextResponse.json({ message: "Dados inválidos." }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${process.env.API_URL}/api${path}`, {
      cache: "no-store",
      method: request.method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return NextResponse.json(await parseBackendResponse(upstream), { status: upstream.status });
  } catch {
    return NextResponse.json({ message: "Não foi possível acessar a API. Tente novamente." }, { status: 502 });
  }
}
