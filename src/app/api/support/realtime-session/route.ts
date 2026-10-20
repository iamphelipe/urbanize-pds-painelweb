import { NextResponse } from "next/server";
import { z } from "zod";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";
import { REALTIME_ORIGIN } from "@/lib/serverEnv";

const API_URL = process.env.API_URL;

const realtimeSessionResponseSchema = z.object({
  token: z.string().min(1),
  expiresInSeconds: z.number().int().positive().max(300),
});

export async function POST() {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const response = await fetch(`${API_URL}/api/support/realtime-session`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
    const data = await parseBackendResponse(response);

    if (!response.ok) {
      return NextResponse.json(data, {
        status: response.status,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const parsedData = realtimeSessionResponseSchema.safeParse(data);

    if (!parsedData.success) {
      return NextResponse.json(
        { message: "Resposta de tempo real inválida" },
        {
          status: 502,
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    return NextResponse.json(
      {
        ...parsedData.data,
        realtimeUrl: REALTIME_ORIGIN,
      },
      {
        headers: {
          "Cache-Control": "no-store",
          Pragma: "no-cache",
        },
      },
    );
  } catch (error) {
    console.error("Erro ao iniciar atendimento em tempo real:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
