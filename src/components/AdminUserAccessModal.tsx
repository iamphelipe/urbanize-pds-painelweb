"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authenticatedFetch } from "@/lib/authenticatedFetch";
import { parseClientResponse } from "@/lib/clientResponse";
import { listDepartments } from "@/services/departmentService";
import type { User } from "@/types/user";

export function AdminUserAccessModal({ user, action, onClose }: {
  user: User;
  action: "password" | "department";
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [departmentId, setDepartmentId] = useState(user.departmentId ?? "");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [generated, setGenerated] = useState<{ temporaryPassword: string; expiresAt: string }>();
  const departments = useQuery({
    queryKey: ["executor-department-options", user.municipalityId, search],
    enabled: action === "department",
    queryFn: () => listDepartments({ municipalityId: user.municipalityId ?? undefined, isActive: true, limit: 100, search }),
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || generated) return;
    setBusy(true);
    setError("");
    try {
      if (action === "password") {
        const response = await authenticatedFetch(`/api/users/${user.id}/temporary-password`, { method: "POST" });
        setGenerated(await parseClientResponse(response, "Não foi possível gerar a senha."));
      } else {
        const response = await authenticatedFetch(`/api/users/executors/${user.id}/department`, {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ departmentId }),
        });
        await parseClientResponse(response, "Não foi possível vincular a secretaria.");
        await queryClient.invalidateQueries({ queryKey: ["users"] });
        onClose();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/65 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="admin-access-title" className="max-h-[calc(100dvh-2rem)] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 text-slate-900">
        <h2 id="admin-access-title" className="text-xl font-semibold">{action === "password" ? "Gerar senha temporária" : "Vincular secretaria"}</h2>
        <p>{user.name} · {user.email}</p>
        {generated ? (
          <div className="space-y-3">
            <p>Mostrada uma única vez. Entregue diretamente ao usuário por um canal seguro.</p>
            <label className="grid gap-1">Senha temporária<input readOnly value={generated.temporaryPassword} className="w-full min-w-0 rounded-xl border p-3 font-mono" /></label>
            <p>Válida até {new Date(generated.expiresAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} (horário de Brasília).</p>
            <button type="button" className="underline" onClick={async () => {
              try { await navigator.clipboard.writeText(generated.temporaryPassword); setNotice("Senha copiada."); }
              catch { setNotice("Selecione a senha e copie manualmente."); }
            }}>Copiar senha</button>
            {notice && <p role="status">{notice}</p>}
          </div>
        ) : (
          <form onSubmit={submit} className="grid gap-3">
            {action === "password" ? (
              <p>A senha atual e as sessões do usuário serão invalidadas. Ele terá até 24 horas para entrar no painel e escolher uma nova senha.</p>
            ) : (
              <>
                <label className="grid gap-1">Buscar secretaria
                  <input value={search} onChange={(event) => { setSearch(event.target.value); setDepartmentId(""); }} className="rounded-xl border p-3" />
                </label>
                <label className="grid gap-1">Secretaria de destino
                  <select required value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} className="rounded-xl border p-3">
                    <option value="">Selecione uma secretaria</option>
                    {departments.data?.departments.map((department) => <option key={department.id} value={department.id}>
                      {department.name}{department.municipality ? ` · ${department.municipality.name}/${department.municipality.state}` : ""}
                    </option>)}
                  </select>
                </label>
                {departments.isPending && <p>Buscando secretarias…</p>}
                {departments.isError && <p role="alert">Não foi possível carregar as secretarias.</p>}
                {departments.data?.departments.length === 0 && <p>Nenhuma secretaria ativa encontrada.</p>}
              </>
            )}
            {error && <p role="alert" className="text-red-700">{error}</p>}
            <button disabled={busy || (action === "department" && !departmentId)} className="rounded-xl bg-green-700 p-3 font-semibold text-white disabled:opacity-60">
              {busy ? "Salvando…" : action === "password" ? "Gerar senha" : "Salvar vínculo"}
            </button>
          </form>
        )}
        <button type="button" disabled={busy} onClick={onClose} className="rounded-xl border px-4 py-2">{generated ? "Fechar" : "Cancelar"}</button>
      </section>
    </div>
  );
}
