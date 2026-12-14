import { NextResponse } from "next/server";

import { parseBackendResponse, requireAuthToken } from "@/lib/apiSecurity";

const API_URL = process.env.API_URL;

export async function GET() {
  const { token, response: authResponse } = await requireAuthToken();

  if (authResponse) return authResponse;

  const response = await fetch(`${API_URL}/api/dashboard/department/stats`, {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await parseBackendResponse(response);

  return NextResponse.json(data, {
    status: response.status,
  });
}
