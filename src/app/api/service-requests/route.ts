import { NextResponse } from "next/server";

import { parseBackendResponse, requireAuthToken } from "@/lib/apiSecurity";

const API_URL = process.env.API_URL

export async function GET(request: Request) {
  const { token, response: authResponse } = await requireAuthToken();

  if (authResponse) return authResponse;

  const { searchParams } = new URL(request.url);

  const response = await fetch(
    `${API_URL}/api/service-requests?${searchParams.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const data = await parseBackendResponse(response);

  return NextResponse.json(data, {
    status: response.status,
  });
}
