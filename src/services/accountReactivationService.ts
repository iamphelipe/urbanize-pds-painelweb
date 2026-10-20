export interface AccountReactivationResult {
  message: string;
}

export class AccountReactivationError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "AccountReactivationError";
  }
}

function getResponseMessage(
  value: unknown,
  fallback: string,
) {
  if (
    value &&
    typeof value === "object" &&
    "message" in value &&
    typeof value.message === "string" &&
    value.message.trim().length > 0
  ) {
    return value.message;
  }

  return fallback;
}

export async function reactivateCitizenAccount(
  token: string,
): Promise<AccountReactivationResult> {
  const response = await fetch(
    "/api/auth/account-reactivation",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token }),
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  const data = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    throw new AccountReactivationError(
      getResponseMessage(
        data,
        "Não foi possível reativar a conta.",
      ),
      response.status,
    );
  }

  return {
    message: getResponseMessage(
      data,
      "Conta reativada com sucesso.",
    ),
  };
}
