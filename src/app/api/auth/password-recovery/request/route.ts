import { NextResponse } from "next/server";

import { parseBackendResponse } from "@/lib/apiSecurity";
import { isValidOrigin } from "@/lib/validateOrigin";
import { passwordRecoveryRequestPayloadSchema } from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

const sensitiveResponseHeaders = {
  "Cache-Control": "no-store",
  Pragma: "no-cache",
  "Referrer-Policy": "no-referrer",
};

function sensitiveJson(data: unknown, status: number) {
  return NextResponse.json(data, {
    status,
    headers: sensitiveResponseHeaders,
  });
}

function safeMessage(value: unknown, fallback: string) {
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
    return sensitiveJson({ message: "Origem inválida" }, 403);
  }

  try {
    const parsedBody = passwordRecoveryRequestPayloadSchema.safeParse(
      await request.json(),
    );

    if (!parsedBody.success) {
      return sensitiveJson({ message: "E-mail inválido" }, 400);
    }

    if (!API_URL) {
      return sensitiveJson(
        { message: "Serviço de recuperação temporariamente indisponível" },
        503,
      );
    }

    const response = await fetch(
      `${API_URL}/api/auth/password-recovery/request`,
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
            ? "Se existir uma conta elegível para este e-mail, enviaremos um código de recuperação."
            : "Não foi possível solicitar a recuperação de senha.",
        ),
      },
      response.status,
    );
  } catch {
    return sensitiveJson(
      { message: "Serviço de recuperação temporariamente indisponível" },
      502,
    );
  }
}
