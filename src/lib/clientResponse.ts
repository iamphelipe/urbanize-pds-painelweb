export class ClientResponseError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ClientResponseError";
  }
}

function getResponseMessage(data: unknown) {
  if (
    typeof data !== "object" ||
    data === null ||
    !("message" in data)
  ) {
    return null;
  }

  return typeof data.message === "string"
    ? data.message
    : null;
}

export async function parseClientResponse<T>(
  response: Response,
  fallbackErrorMessage: string,
): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";
  let data: unknown = null;

  if (contentType.includes("json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new ClientResponseError(
      response.status,
      getResponseMessage(data) ?? fallbackErrorMessage,
    );
  }

  if (data === null) {
    throw new Error(
      "O servidor retornou uma resposta inválida. Tente novamente.",
    );
  }

  return data as T;
}
