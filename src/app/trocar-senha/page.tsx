"use client";

import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { LoadingSpinner } from "@/components/LoadingSpinner";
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
    <main className="urbanize-login-page relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-8 text-slate-900 dark:bg-slate-950! dark:bg-none! dark:text-slate-100 dark:after:opacity-10! sm:px-8">
      <div aria-hidden="true" className="urbanize-orb urbanize-orb-one" />
      <div aria-hidden="true" className="urbanize-orb urbanize-orb-two" />
      <span aria-hidden="true" className="urbanize-leaf urbanize-leaf-one" />
      <section aria-labelledby="change-password-title" className="urbanize-login-card relative z-10 w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/80 bg-white/80 p-5 shadow-2xl shadow-emerald-950/10 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/80 dark:shadow-black/30 sm:p-9">
        <div aria-hidden="true" className="urbanize-card-shine" />
        <div className="relative">
          <header className="mb-6">
            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300">
                <ShieldCheck aria-hidden="true" className="size-6" />
              </span>
              <div>
                <p className="text-xs font-bold tracking-wide text-green-800 dark:text-green-300">Urbanize PDS</p>
                <p className="text-sm text-slate-600">Segurança da conta</p>
              </div>
            </div>
            <h1 id="change-password-title" className="mt-5 text-2xl font-black tracking-tight dark:text-white! dark:[text-shadow:none]! sm:text-3xl">Trocar senha</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">Para entrar no painel, substitua a senha temporária por uma nova.</p>
          </header>
          <form onSubmit={submit} className="space-y-4">
            <PasswordField name="newPassword" label="Nova senha" disabled={busy} />
            <PasswordField name="confirmPassword" label="Confirmar nova senha" disabled={busy} />
            <p id="new-password-hint" className="text-xs leading-relaxed text-slate-600">Use pelo menos 15 caracteres e evite senhas comuns.</p>
            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">{error}</p>}
            <button type="submit" disabled={busy} className="urbanize-login-button">
              {busy ? <LoadingSpinner size="sm" tone="light" label="Salvando senha" /> : "Salvar nova senha"}
            </button>
          </form>
          <Link href="/login" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-green-800 hover:underline dark:text-green-300">
            <ArrowLeft aria-hidden="true" className="size-4" /> Voltar para o login
          </Link>
        </div>
      </section>
    </main>
  );
}

function PasswordField({ name, label, disabled }: { name: string; label: string; disabled: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>
      <div className="urbanize-input-wrapper">
        <span className="urbanize-input-icon"><LockKeyhole aria-hidden="true" className="size-5" /></span>
        <input id={name} name={name} type={visible ? "text" : "password"} autoComplete="new-password"
          aria-describedby="new-password-hint" required minLength={15} maxLength={72} disabled={disabled}
          className="urbanize-input urbanize-input-with-password-toggle pr-12! dark:border-slate-700! dark:bg-slate-950! dark:text-slate-100!" />
        <button type="button" onClick={() => setVisible(!visible)} aria-pressed={visible} disabled={disabled}
          aria-label={visible ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-2xl text-slate-600 focus-visible:outline-2 focus-visible:outline-green-600">
          {visible ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
        </button>
      </div>
    </div>
  );
}
