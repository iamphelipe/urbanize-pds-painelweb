"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { confirmStaffEmailChange, requestStaffEmailChange } from "@/services/profileService";
import { useAuthStore } from "@/store/authStore";

const inputStyle = "w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-200";
const buttonStyle = "rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50";

export function EmailChangeForm({ currentEmail }: { currentEmail: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [requestedEmail, setRequestedEmail] = useState("");
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const send = useMutation({
    mutationFn: requestStaffEmailChange,
    onSuccess: (result) => {
      setRequestedEmail(result.email);
      setPassword("");
    },
  });
  const confirm = useMutation({
    mutationFn: confirmStaffEmailChange,
    onSuccess: () => {
      clearAuth();
      queryClient.clear();
      router.replace("/login");
    },
  });
  const error = requestedEmail ? confirm.error : send.error;

  return (
    <section id="profile-email-change" tabIndex={-1} aria-labelledby="profile-email-change-title"
      className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
      <h2 id="profile-email-change-title" className="text-xl font-bold text-slate-900">Alterar e-mail</h2>
      <p className="mt-2 text-sm text-slate-600">
        Informe o novo e-mail e sua senha atual. Enviaremos um código para {currentEmail} e outro para o novo endereço.
        Depois da troca, entre novamente com o novo e-mail.
      </p>
      <p className="mt-2 text-sm text-slate-600">
        A verificação é feita nos dois e-mails: abra a caixa de entrada de cada endereço e copie o código no campo correspondente abaixo.
        Confira também a pasta de spam. Sua localização não é usada nessa confirmação.
      </p>
      {requestedEmail ? (
        <form className="mt-4 space-y-4" onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          confirm.mutate({ code: String(fields.get("code")), currentEmailCode: String(fields.get("currentEmailCode")) });
        }}>
          <p role="status" className="text-sm text-slate-700">
            Os códigos enviados para {currentEmail} e {requestedEmail} expiram em 10 minutos.
          </p>
          <label className="block space-y-1 text-sm font-semibold text-slate-700">
            <span>Código do e-mail atual</span>
            <input name="currentEmailCode" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required className={inputStyle} />
          </label>
          <label className="block space-y-1 text-sm font-semibold text-slate-700">
            <span>Código do novo e-mail</span>
            <input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required className={inputStyle} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={confirm.isPending} className={buttonStyle}>
              {confirm.isPending ? "Confirmando…" : "Confirmar troca"}
            </button>
            <button type="button" disabled={confirm.isPending} className="text-sm font-semibold text-green-700"
              onClick={() => { confirm.reset(); setRequestedEmail(""); }}>
              Voltar ou reenviar códigos
            </button>
          </div>
        </form>
      ) : (
        <form className="mt-4 space-y-4" onSubmit={(event) => {
          event.preventDefault();
          send.mutate({ email: email.trim(), currentPassword: password });
        }}>
          <label className="block space-y-1 text-sm font-semibold text-slate-700">
            <span>Novo e-mail</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)}
              autoComplete="email" maxLength={180} required className={inputStyle} />
          </label>
          <label className="block space-y-1 text-sm font-semibold text-slate-700">
            <span>Senha atual</span>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password" required className={inputStyle} />
          </label>
          <button type="submit" disabled={send.isPending} className={buttonStyle}>
            {send.isPending ? "Enviando…" : "Enviar códigos"}
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{error.message}</p>}
    </section>
  );
}
