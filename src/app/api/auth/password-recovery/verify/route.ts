import { NextResponse } from "next/server";

import { parseBackendResponse } from "@/lib/apiSecurity";
import { isValidOrigin } from "@/lib/validateOrigin";
import { passwordRecoveryVerifyPayloadSchema } from "@/validators/apiValidator";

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
    const parsedBody = passwordRecoveryVerifyPayloadSchema.safeParse(
      await request.json(),
    );

    if (!parsedBody.success) {
      return sensitiveJson(
        { message: "Código de recuperação inválido ou expirado" },
        400,
      );
    }

    if (!API_URL) {
      return sensitiveJson(
        { message: "Serviço de recuperação temporariamente indisponível" },
        503,
      );
    }

    const response = await fetch(
      `${API_URL}/api/auth/password-recovery/verify`,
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

    if (!response.ok) {
      return sensitiveJson(
        {
          message: safeMessage(
            data,
            "Código de recuperação inválido ou expirado",
          ),
        },
        response.status,
      );
    }

    const resetToken =
      data &&
      typeof data === "object" &&
      "resetToken" in data &&
      typeof data.resetToken === "string" &&
      /^[a-f0-9]{64}$/.test(data.resetToken)
        ? data.resetToken
        : null;

    const expiresInSeconds =
      data &&
      typeof data === "object" &&
      "expiresInSeconds" in data &&
      typeof data.expiresInSeconds === "number" &&
      Number.isFinite(data.expiresInSeconds) &&
      data.expiresInSeconds > 0
        ? data.expiresInSeconds
        : null;

    if (!resetToken || !expiresInSeconds) {
      return sensitiveJson(
        { message: "Resposta inválida do serviço de recuperação" },
        502,
      );
    }

    return sensitiveJson(
      {
        resetToken,
        expiresInSeconds,
      },
      200,
    );
  } catch {
    return sensitiveJson(
      { message: "Serviço de recuperação temporariamente indisponível" },
      502,
    );
  }
}
