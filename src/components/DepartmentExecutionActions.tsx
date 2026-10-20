"use client";
import { useDeferredValue, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ConfirmModal } from "./ConfirmModal";
import { ThirdPartyServiceHistory } from "./ThirdPartyServiceHistory";
import { useAuthStore } from "@/store/authStore";
import { assumeSecretaryExecution, completeDepartmentExecution, getThirdPartyProviders } from "@/services/serviceRequestService";
import type { ServiceRequest } from "@/types/serviceRequest";

type Origin = "SECRETARY" | "THIRD_PARTY" | "SECRETARY_AND_THIRD_PARTY";
const inputClass = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100 disabled:opacity-60";

function localDateTime() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 19);
}

export function DepartmentExecutionActions({ request }: { request: ServiceRequest }) {
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [origin, setOrigin] = useState<Origin>("SECRETARY");
  const [performedAt, setPerformedAt] = useState(localDateTime);
  const [note, setNote] = useState("");
  const [providerId, setProviderId] = useState("");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [thirdPartyName, setThirdPartyName] = useState("");
  const [document, setDocument] = useState("");
  const [reference, setReference] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<"assume" | "complete" | null>(null);
  const external = origin !== "SECRETARY";
  const canAct = user?.role === "DEPARTMENT_MANAGER" &&
    ["FORWARDED_TO_DEPARTMENT", "ASSIGNED_TO_EXECUTOR", "IN_PROGRESS"].includes(request.status) &&
    request.completion?.status !== "PENDING";

  const providers = useQuery({
    queryKey: ["third-party-providers", deferredSearch],
    queryFn: () => getThirdPartyProviders(deferredSearch),
    enabled: canAct && expanded && external,
  });
  async function refresh() {
    await Promise.all([
      ["service-request", request.id], ["service-request-history", request.id],
      ["service-requests"], ["executor-assigned-requests"], ["dashboard-stats"],
      ["third-party-providers"], ["third-party-history"],
    ].map((queryKey) => client.invalidateQueries({ queryKey })));
  }
  const assume = useMutation({
    mutationFn: () => assumeSecretaryExecution(request.id),
    onSuccess: async () => { setConfirmation(null); setExpanded(true); await refresh(); },
    onError: () => setConfirmation(null),
  });
  const complete = useMutation({
    mutationFn: () => completeDepartmentExecution(request.id, {
      origin, note, performedAt: new Date(performedAt).toISOString(),
      ...(external ? {
        ...(providerId && providerId !== "NEW" ? { thirdPartyProviderId: providerId } : { thirdPartyName, thirdPartyDocument: document.trim() || undefined }),
        externalReference: reference.trim() || undefined,
      } : {}),
    }),
    onSuccess: async () => { setConfirmation(null); await refresh(); },
    onError: () => setConfirmation(null),
  });
  if (!canAct) return null;
  const pending = assume.isPending || complete.isPending;
  const otherSecretary = Boolean(request.secretaryExecutorId && request.secretaryExecutorId !== user?.id);

  function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    if (!accepted) { setError("Confirme a responsabilidade pela conclusão."); return; }
    if (origin !== "THIRD_PARTY" && otherSecretary) { setError("Outro secretário assumiu a execução."); return; }
    if (!performedAt || Number.isNaN(new Date(performedAt).getTime()) || new Date(performedAt).getTime() > Date.now() + 60_000) {
      setError("Informe uma data válida, sem indicar uma conclusão futura."); return;
    }
    setConfirmation("complete");
  }
  return <>
    <section className="mt-6 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
      <h2 className="font-bold text-slate-900">Execução pelo secretário ou por terceiro</h2>
      <p className="mt-2 text-sm text-slate-600">Registre o serviço realizado. Ao confirmar, a demanda será concluída sob sua responsabilidade.</p>
      {request.secretaryExecutor && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
        Execução assumida por {request.secretaryExecutor.name}
        {request.secretaryExecutionStartedAt ? ` em ${new Date(request.secretaryExecutionStartedAt).toLocaleString("pt-BR")}` : ""}.
      </p>}
      <div className="mt-4 flex flex-wrap gap-3">
        {!request.secretaryExecutorId && <button type="button" disabled={pending} onClick={() => setConfirmation("assume")}
          className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">Assumir execução</button>}
        <button type="button" disabled={pending} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
          className="rounded-xl border border-emerald-700 px-4 py-3 text-sm font-semibold text-emerald-700 disabled:opacity-50">
          {expanded ? "Fechar formulário" : "Registrar conclusão"}
        </button>
      </div>
      {expanded && <form className="mt-5 space-y-5" onSubmit={submit}>
        <fieldset disabled={pending} className="space-y-5">
          <label className="block text-sm font-medium text-slate-700">Quem executou?
            <select value={origin} onChange={(event) => { setOrigin(event.target.value as Origin); setAccepted(false); }} className={inputClass}>
              <option value="SECRETARY" disabled={otherSecretary}>Eu, secretário responsável</option>
              <option value="THIRD_PARTY">Empresa ou profissional terceiro</option>
              <option value="SECRETARY_AND_THIRD_PARTY" disabled={otherSecretary}>Eu, em conjunto com um terceiro</option>
            </select>
          </label>
          {external && <div className="rounded-xl bg-slate-50 p-4">
            <label className="block text-sm font-medium text-slate-700">Buscar terceiro cadastrado
              <input value={search} maxLength={160} onChange={(event) => { setSearch(event.target.value); setProviderId(""); }} className={inputClass} placeholder="Nome da empresa ou do profissional" />
            </label>
            <label className="mt-4 block text-sm font-medium text-slate-700">Empresa ou profissional
              <select required value={providerId} onChange={(event) => setProviderId(event.target.value)} className={inputClass}>
                <option value="">Selecione um terceiro</option>
                <option value="NEW">Cadastrar novo terceiro</option>
                {providers.data?.data.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}{provider.document ? ` · ${provider.document}` : ""}</option>)}
              </select>
            </label>
            {providers.isLoading && <p role="status" className="mt-2 text-sm text-slate-500">Carregando terceiros…</p>}
            {providers.error && <p role="alert" className="mt-2 text-sm text-red-700">{providers.error.message}</p>}
            {(providers.data?.meta.total ?? 0) > 100 && <p className="mt-2 text-xs text-slate-500">Mostrando 100 cadastros. Use a busca para localizar outro terceiro.</p>}
            {providerId === "NEW" && <div className="mt-4 grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">Nome
                <input required minLength={2} maxLength={160} value={thirdPartyName} onChange={(event) => setThirdPartyName(event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">CPF/CNPJ ou identificação (opcional)
                <input maxLength={32} value={document} onChange={(event) => setDocument(event.target.value)} className={inputClass} />
              </label>
            </div>}
            {providerId && providerId !== "NEW" && <ThirdPartyServiceHistory key={providerId} providerId={providerId} />}
            <label className="mt-4 block text-sm font-medium text-slate-700">Contrato ou ordem de serviço (opcional)
              <input maxLength={160} value={reference} onChange={(event) => setReference(event.target.value)} className={inputClass} />
            </label>
          </div>}
          <label className="block text-sm font-medium text-slate-700">Data e hora em que o serviço foi concluído
            <input required type="datetime-local" step="1" value={performedAt} onChange={(event) => setPerformedAt(event.target.value)} className={inputClass} />
          </label>
          <label className="block text-sm font-medium text-slate-700">Descrição do serviço realizado
            <textarea required minLength={10} maxLength={1000} rows={4} value={note} onChange={(event) => setNote(event.target.value)} className={inputClass} />
          </label>
          <label className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <input required type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-1 h-4 w-4 shrink-0" />
            Confirmo que o serviço foi concluído e assumo a responsabilidade pelas informações declaradas.
          </label>
          <button type="submit" className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Confirmar e concluir demanda</button>
        </fieldset>
      </form>}
      {(error || assume.error || complete.error) && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{error || assume.error?.message || complete.error?.message}</p>}
    </section>
    <ConfirmModal open={confirmation !== null} title={confirmation === "assume" ? "Assumir execução?" : "Concluir demanda?"}
      description={confirmation === "assume" ? "Você ficará registrado como secretário responsável pela execução e a demanda passará para Em execução." : "A demanda será concluída imediatamente, com aprovação automática pelo sistema e sob sua responsabilidade. A declaração ficará no histórico."}
      confirmText={confirmation === "assume" ? "Assumir execução" : "Confirmar e concluir"} loading={pending} variant="success"
      onConfirm={() => { if (pending) return; if (confirmation === "assume") assume.mutate(); else if (confirmation === "complete" && accepted) complete.mutate(); }}
      onClose={() => { if (!pending) setConfirmation(null); }} />
  </>;
}
