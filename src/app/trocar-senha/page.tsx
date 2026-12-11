"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

export default function TemporaryPasswordPage() {
  const router = useRouter();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("newPassword") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");
    if (newPassword !== confirmPassword) { setError("As senhas devem ser iguais."); return; }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/temporary-password/change", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword, confirmPassword }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message ?? "Não foi possível trocar a senha.");
      clearAuth();
      router.replace("/senha-alterada");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível trocar a senha.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto my-16 max-w-lg rounded-2xl border border-slate-200 p-8 shadow-sm">
      <h1 className="text-3xl font-bold">Trocar senha</h1>
      <p className="my-4">Crie uma nova senha para entrar no painel. Use pelo menos 15 caracteres e evite senhas comuns.</p>
      <form onSubmit={submit} className="grid gap-4">
        <label className="grid gap-1">Nova senha
          <input name="newPassword" type="password" autoComplete="new-password" required minLength={15} maxLength={72} className="rounded-xl border p-3" />
        </label>
        <label className="grid gap-1">Confirmar nova senha
          <input name="confirmPassword" type="password" autoComplete="new-password" required minLength={15} maxLength={72} className="rounded-xl border p-3" />
        </label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button disabled={busy} className="rounded-xl bg-green-700 p-3 font-semibold text-white disabled:opacity-60">
          {busy ? "Salvando…" : "Salvar nova senha"}
        </button>
      </form>
      <Link href="/login" className="mt-4 inline-block underline">Voltar para o login</Link>
    </main>
  );
}
