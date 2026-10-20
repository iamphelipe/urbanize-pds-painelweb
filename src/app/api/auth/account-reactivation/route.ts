import { NextResponse } from "next/server";

import {
  parseBackendResponse,
} from "@/lib/apiSecurity";
import { isValidOrigin } from "@/lib/validateOrigin";
import {
  accountReactivationPayloadSchema,
} from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

const sensitiveResponseHeaders = {
  "Cache-Control": "no-store",
  Pragma: "no-cache",
  "Referrer-Policy": "no-referrer",
};

function sensitiveJson(
  data: unknown,
  status: number,
) {
  return NextResponse.json(data, {
    status,
    headers: sensitiveResponseHeaders,
  });
}

function safeMessage(
  value: unknown,
  fallback: string,
) {
  if (
    value &&
    typeof value === "object" &&
    "message" in value &&
    typeof value.message === "string" &&
    value.message.trim().length > 0 &&
    value.message.length <= 300
  ) {
    return value.message;
  }

  return fallback;
}

export async function POST(request: Request) {
  if (!(await isValidOrigin())) {
    return sensitiveJson(
      { message: "Origem inválida" },
      403,
    );
  }

  try {
    const parsedBody =
      accountReactivationPayloadSchema.safeParse(
        await request.json(),
      );

    if (!parsedBody.success) {
      return sensitiveJson(
        { message: "Token de reativação inválido" },
        400,
      );
    }

    if (!API_URL) {
      return sensitiveJson(
        {
          message:
            "Serviço de reativação temporariamente indisponível",
        },
        503,
      );
    }

    const response = await fetch(
      `${API_URL}/api/auth/account-reactivation`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(parsedBody.data),
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      },
    );

    const data = await parseBackendResponse(response);

    return sensitiveJson(
      {
        message: safeMessage(
          data,
          response.ok
            ? "Conta reativada com sucesso."
            : "Não foi possível reativar a conta.",
        ),
      },
      response.status,
    );
  } catch {
    return sensitiveJson(
      {
        message:
          "Serviço de reativação temporariamente indisponível",
      },
      502,
    );
  }
}
