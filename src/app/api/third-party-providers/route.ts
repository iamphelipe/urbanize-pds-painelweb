import { NextResponse } from "next/server";
import { parseBackendResponse, requireAuthToken } from "@/lib/apiSecurity";
export async function GET(request: Request) {
  try {
    const { token, response: authResponse } = await requireAuthToken();
    if (authResponse) return authResponse;
    const search = new URL(request.url).searchParams.get("search") ?? "";
    const params = new URLSearchParams({ search, limit: "100" });
    const response = await fetch(`${process.env.API_URL}/api/third-party-providers?${params}`, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    return NextResponse.json(await parseBackendResponse(response), { status: response.status });
  } catch {
    return NextResponse.json({ message: "Erro ao consultar terceiros" }, { status: 500 });
  }
}
