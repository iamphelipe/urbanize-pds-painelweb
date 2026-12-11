import { NextResponse } from "next/server";
import { parseBackendResponse, requireAuthToken, requireValidOrigin } from "@/lib/apiSecurity";

export async function adminUserProxy(request: Request, path: string, body?: object) {
  const invalid = await requireValidOrigin();
  if (invalid) return invalid;
  const { token, response } = await requireAuthToken();
  if (response) return response;
  try {
    const upstream = await fetch(`${process.env.API_URL}/api${path}`, {
      method: request.method, cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return NextResponse.json(await parseBackendResponse(upstream), {
      status: upstream.status, headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ message: "Não foi possível acessar a API." }, { status: 502 });
  }
}
