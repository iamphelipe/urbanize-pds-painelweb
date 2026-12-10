"use client";

import { useState, type FormEvent } from "react";
import { abuseReasons, moderationButton, moderationInput, submitAbuseAction } from "@/lib/abuseReports";

export function AbuseReportCard({ requestId }: { requestId: string }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || sent) return;
    setBusy(true);
    setError("");
    try {
      setSent(await submitAbuseAction(`/api/service-requests/${requestId}/abuse-reports`, { reason, note }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm">
      <summary className="cursor-pointer font-semibold">Sinalizar possível abuso</summary>
      <p className="my-3 text-sm text-slate-600">
        A sinalização é enviada ao Administrador e não altera o andamento da solicitação.
      </p>
      {sent ? <p role="status" className="text-green-700">{sent}</p> : (
        <form className="grid max-w-xl gap-4" onSubmit={submit}>
          <label className="grid gap-1">Motivo
            <select required value={reason} onChange={(event) => setReason(event.target.value)} className={moderationInput}>
              <option value="">Selecione um motivo</option>
              {Object.entries(abuseReasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="grid gap-1">O que aconteceu?
            <textarea required minLength={10} maxLength={500} rows={3} value={note} onChange={(event) => setNote(event.target.value)} className={moderationInput} placeholder="Descreva os indícios. Evite incluir dados pessoais." />
          </label>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <button type="submit" disabled={busy || !reason || note.trim().length < 10} className={`justify-self-start ${moderationButton}`}>
            {busy ? "Enviando…" : "Enviar ao Administrador"}
          </button>
        </form>
      )}
    </details>
  );
}
