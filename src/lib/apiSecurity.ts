import { NextResponse } from "next/server";

import { getAuthToken } from "@/lib/getAuthToken";
import { isValidOrigin } from "@/lib/validateOrigin";

export function unauthorized(message = "Não autenticado") {
  return NextResponse.json({ message }, { status: 401 });
}

export function forbidden(message = "Origem inválida") {
  return NextResponse.json({ message }, { status: 403 });
}

export async function requireAuthToken() {
  const token = await getAuthToken();

  if (!token) {
    return { token: null, response: unauthorized() };
  }

  return { token, response: null };
}

export async function requireValidOrigin() {
  if (await isValidOrigin()) {
    return null;
  }

  return forbidden();
}

export async function parseBackendResponse(response: Response) {
  const text = await response.text();

  if (!text) {
    return { message: "Resposta vazia do servidor" };
  }

  try {
    return JSON.parse(text);
  } catch {
    return { message: "Resposta inválida do servidor" };
  }
}

export function proxyJson(data: unknown, status: number) {
  return NextResponse.json(data, { status });
}
