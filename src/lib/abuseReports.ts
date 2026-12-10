import { authenticatedFetch } from "@/lib/authenticatedFetch";

export const abuseReasons = {
  SPAM: "Spam",
  FALSE_INFORMATION: "Informação possivelmente falsa",
  OFFENSIVE_CONTENT: "Conteúdo ofensivo",
  OTHER: "Outro motivo",
} as const;

export async function submitAbuseAction(url: string, body: object) {
  const response = await authenticatedFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? "Não foi possível concluir a operação.");
  }
  return data?.message as string;
}

export const moderationInput = "w-full rounded-xl border border-slate-300 bg-white p-3 text-slate-900";
export const moderationButton = "rounded-xl bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-50";
