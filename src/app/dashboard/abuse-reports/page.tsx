"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { authenticatedFetch } from "@/lib/authenticatedFetch";
import { abuseReasons, moderationButton, moderationInput, submitAbuseAction } from "@/lib/abuseReports";
import { useAuthStore } from "@/store/authStore";

type Queue = "PENDING" | "REVIEWED";
type Item = {
  id: string;
  status: "PENDING" | "DISMISSED" | "SUSPENDED";
  reason: keyof typeof abuseReasons;
  note: string;
  createdAt: string;
  reviewedAt: string | null;
  decisionNote: string | null;
  suspensionUntil: string | null;
  revokedAt?: string | null;
  revocationNote?: string | null;
  revokedBy?: { name: string } | null;
  reviewer: { name: string } | null;
  reporter: { name: string; role: string } | null;
  serviceRequest: {
    id: string;
    city: string;
    state: string;
    categoryName: string;
    citizen: { name: string; role: string; requestSuspendedUntil: string | null } | null;
  };
};

const formatDate = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo",
});
const date = (value: string) => formatDate.format(new Date(value));

function RevokeForm({ id, onRevoked }: { id: string; onRevoked: (message: string) => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const justification = note.trim();
    if (busy || justification.length < 10) return;
    setBusy(true);
    setError("");
    try {
      onRevoked(await submitAbuseAction(`/api/abuse-reports/${id}/revoke-suspension`, { note: justification }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível revogar a suspensão.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="mt-4">
      <summary className="cursor-pointer font-semibold text-green-800 dark:text-green-300">Revogar suspensão</summary>
      <form className="mt-3 grid max-w-xl gap-3" onSubmit={submit}>
        <p className="text-sm text-slate-600">O cidadão poderá enviar novas solicitações imediatamente, desde que não tenha outra suspensão ativa. A decisão original ficará no histórico.</p>
        <label className="grid gap-1">Justificativa da revogação
          <textarea required minLength={10} maxLength={500} rows={3} value={note}
            onChange={(event) => setNote(event.target.value)} className={moderationInput} />
        </label>
        {error && <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>}
        <button className={`justify-self-start ${moderationButton}`} disabled={busy || note.trim().length < 10}>
          {busy ? "Revogando…" : "Confirmar revogação"}
        </button>
      </form>
    </details>
  );
}

function ReviewForm({ item, onReviewed }: { item: Item; onReviewed: (message: string) => void }) {
  const [action, setAction] = useState("DISMISS");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canSuspend = item.serviceRequest.citizen?.role === "CITIZEN";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (action !== "DISMISS" && !canSuspend)) return;
    setBusy(true);
    setError("");
    try {
      const payload = action === "DISMISS" ? { action, note } : { action: "SUSPEND", days: Number(action), note };
      onReviewed(await submitAbuseAction(`/api/abuse-reports/${item.id}/review`, payload));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="mt-4">
      <summary className="cursor-pointer font-semibold text-green-800">Analisar sinalização</summary>
      <form className="mt-4 grid max-w-xl gap-4" onSubmit={submit}>
        <label className="grid gap-1">Decisão
          <select value={action} onChange={(event) => setAction(event.target.value)} className={moderationInput}>
            <option value="DISMISS">Arquivar sem suspender</option>
            {canSuspend && <option value="1">Suspender novos envios por 24 horas</option>}
            {canSuspend && <option value="7">Suspender novos envios por 7 dias</option>}
          </select>
        </label>
        <label className="grid gap-1">Justificativa
          <textarea required minLength={10} maxLength={500} rows={3} value={note} onChange={(event) => setNote(event.target.value)} className={moderationInput} />
        </label>
        {action !== "DISMISS" && <p className="text-sm text-slate-700">O cidadão poderá entrar, acompanhar pedidos existentes e acessar o suporte.</p>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button className={`justify-self-start ${moderationButton}`} disabled={busy || note.trim().length < 10}>
          {busy ? "Registrando…" : "Confirmar decisão"}
        </button>
      </form>
    </details>
  );
}

export default function AbuseReportsPage() {
  const user = useAuthStore((state) => state.user);
  const [status, setStatus] = useState<Queue>("PENDING");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState("");
  const queue = useQuery({
    queryKey: ["abuse-reports", user?.id, status, page],
    enabled: user?.role === "ADMIN",
    queryFn: async ({ signal }) => {
      const response = await authenticatedFetch(`/api/abuse-reports?status=${status}&page=${page}`, { signal, cache: "no-store" });
      if (!response.ok) throw new Error("Não foi possível carregar as sinalizações.");
      return response.json() as Promise<{ items: Item[]; hasNext: boolean; checkedAt: string; canRevokeSuspensions?: boolean }>;
    },
  });

  if (!user) return null;
  if (user.role !== "ADMIN") return <p role="alert">Acesso exclusivo do Administrador.</p>;

  return (
    <section className="space-y-5">
      <h1 className="text-3xl font-bold">Sinalizações de abuso</h1>
      <p>Confira a solicitação e os indícios antes de tomar uma decisão.</p>
      <div className="flex gap-2">
        {(["PENDING", "REVIEWED"] as const).map((value) => (
          <button key={value} type="button" aria-pressed={status === value} className={status === value ? moderationButton : "rounded-xl border px-4 py-2"} onClick={() => { setStatus(value); setPage(1); setNotice(""); }}>
            {value === "PENDING" ? "Pendentes" : "Analisadas"}
          </button>
        ))}
      </div>
      {notice && <p role="status">{notice}</p>}
      {queue.isPending && <p>Carregando sinalizações…</p>}
      {queue.isError && <p role="alert">{queue.error.message} <button className="underline" onClick={() => void queue.refetch()}>Tentar novamente</button></p>}
      {queue.data?.items.length === 0 && <p>Nenhuma sinalização nesta página.</p>}
      {queue.data?.items.map((item) => {
        const { serviceRequest } = item;
        const until = serviceRequest.citizen?.requestSuspendedUntil;
        const checkedAt = Date.parse(queue.data.checkedAt);
        const hasActiveSuspension = item.status === "SUSPENDED" && !item.revokedAt &&
          item.suspensionUntil && Date.parse(item.suspensionUntil) > checkedAt;
        const canRevoke = queue.data.canRevokeSuspensions && hasActiveSuspension &&
          serviceRequest.citizen?.role === "CITIZEN";
        return (
          <article key={item.id} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm">
            <h2 className="text-lg font-semibold">{abuseReasons[item.reason]}</h2>
            <p className="text-sm text-slate-600">
              {item.reporter?.name ?? "Conta removida"}{item.reporter?.role === "MANAGER" ? " (Gestor)" : item.reporter?.role === "DEPARTMENT_MANAGER" ? " (Secretaria)" : ""} · {date(item.createdAt)}
            </p>
            <p className="whitespace-pre-wrap break-words">{item.note}</p>
            <p>Cidadão: {serviceRequest.citizen?.name ?? "Cadastro indisponível"}</p>
            <Link href={`/dashboard/requests/${serviceRequest.id}`} className="text-green-800 underline dark:text-green-300">
              Ver solicitação · {serviceRequest.categoryName} · {serviceRequest.city}/{serviceRequest.state}
            </Link>
            {until && Date.parse(until) > checkedAt && <p>Novos envios suspensos até {date(until)} (Brasília).</p>}
            {item.status === "PENDING" ? (
              <ReviewForm item={item} onReviewed={(message) => {
                setNotice(message);
                if (page > 1 && queue.data?.items.length === 1) setPage(page - 1);
                void queue.refetch();
              }} />
            ) : (
              <div className="mt-3 border-t pt-3">
                <p className="font-semibold">{item.status === "DISMISSED" ? "Arquivada" : "Suspensão aplicada"}</p>
                <p>{item.reviewer?.name ?? "Conta removida"}{item.reviewedAt && ` · ${date(item.reviewedAt)}`}</p>
                <p className="whitespace-pre-wrap break-words">{item.decisionNote}</p>
                {item.suspensionUntil && <p>Prazo registrado: {date(item.suspensionUntil)} (Brasília)</p>}
                {item.revokedAt ? (
                  <div className="mt-3 space-y-1 rounded-xl border border-green-200 p-3 dark:border-green-900">
                    <p className="font-semibold text-green-800 dark:text-green-300">Suspensão revogada</p>
                    <p>{item.revokedBy?.name ?? "Conta removida"} · {date(item.revokedAt)} (Brasília)</p>
                    <p className="whitespace-pre-wrap break-words">{item.revocationNote}</p>
                  </div>
                ) : (
                  canRevoke && <RevokeForm id={item.id} onRevoked={(message) => {
                    setNotice(message);
                    void queue.refetch();
                  }} />
                )}
              </div>
            )}
          </article>
        );
      })}
      {(page > 1 || queue.data?.hasNext) && (
        <nav aria-label="Páginas de sinalizações" className="flex gap-3">
          <button className={moderationButton} disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
          <button className={moderationButton} disabled={!queue.data?.hasNext} onClick={() => setPage(page + 1)}>Próxima</button>
        </nav>
      )}
    </section>
  );
}
