import { NextRequest, NextResponse } from "next/server";
import { requireAuthToken, parseBackendResponse } from "@/lib/apiSecurity";

export async function proxyManagementReport(
  request: NextRequest,
  path: string,
  binary = false,
) {
  const { token, response: authResponse } = await requireAuthToken();
  if (authResponse) return authResponse;
  try {
    if (!process.env.API_URL) throw new Error("API_URL ausente");
    const url = `${process.env.API_URL}/api/reports/management${path}${request.nextUrl.search}`;
    const backend = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(45000),
    });
    const headers = { "Cache-Control": "private, no-store" };
    if (!binary || !backend.ok)
      return NextResponse.json(await parseBackendResponse(backend), {
        status: backend.status,
        headers,
      });
    return new NextResponse(await backend.arrayBuffer(), {
      status: backend.status,
      headers: {
        ...headers,
        "Content-Type":
          backend.headers.get("Content-Type") ?? "application/octet-stream",
        "Content-Disposition":
          backend.headers.get("Content-Disposition") ?? "attachment",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Não foi possível carregar o relatório. Tente novamente." },
      { status: 502, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
