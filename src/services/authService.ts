import { LoginResponse } from "@/types/auth";

interface LoginData {
  email: string;
  password: string;
}

export async function login(data: LoginData): Promise<LoginResponse> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Erro ao fazer login");
  }

  return result;
}