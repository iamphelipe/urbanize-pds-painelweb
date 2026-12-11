"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Building2, Check, Clock3, Copy, Eye, EyeOff, KeyRound, ShieldAlert } from "lucide-react";
import { UserManagementDialog, userDialogButton, userDialogInput, userDialogSecondaryButton } from "@/components/UserManagementDialog";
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
  const formId = useId();
  const copyButton = useRef<HTMLButtonElement>(null);
  const [showPassword, setShowPassword] = useState(false);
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

  useEffect(() => {
    if (generated) copyButton.current?.focus();
  }, [generated]);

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

  const isPassword = action === "password";
  const title = isPassword ? (generated ? "Senha temporária gerada" : "Gerar senha temporária") : "Vincular secretaria";

  return (
    <UserManagementDialog title={title}
      description={isPassword ? "Recupere o acesso deste usuário ao painel." : "Defina a secretaria de atuação deste executor."}
      icon={isPassword ? KeyRound : Building2} busy={busy} onClose={onClose}
      footer={
        <>
          <button type="button" disabled={busy} onClick={onClose} className={userDialogSecondaryButton}>{generated ? "Fechar" : "Cancelar"}</button>
          {!generated && (
            <button type="submit" form={formId} disabled={busy || (!isPassword && !departmentId)} className={userDialogButton}>
              {busy ? "Salvando…" : isPassword ? "Gerar senha" : "Salvar vínculo"}
            </button>
          )}
        </>
      }>
      <div className="mb-4 min-w-0 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 [overflow-wrap:anywhere]">
        <p className="text-sm font-semibold">{user.name}</p>
        <p className="mt-0.5 text-sm text-slate-600">{user.email}</p>
      </div>
      {generated ? (
        <div className="space-y-4">
          <p className="flex gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm leading-relaxed text-green-800 dark:border-green-900 dark:bg-green-950/50 dark:text-green-200">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Esta senha só fica disponível nesta tela. Entregue-a ao usuário por um canal seguro antes de fechar.
          </p>
          <label htmlFor={`${formId}-password`} className="block text-sm font-semibold text-slate-700">Senha temporária</label>
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-0 flex-1 basis-32">
              <input id={`${formId}-password`} type={showPassword ? "text" : "password"} readOnly autoComplete="off" value={generated.temporaryPassword}
                className={`${userDialogInput} pr-12 font-mono`} />
              <button type="button" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-green-600">
                {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              </button>
            </div>
            <button ref={copyButton} type="button" className={userDialogSecondaryButton} onClick={async () => {
              try { await navigator.clipboard.writeText(generated.temporaryPassword); setNotice("Senha copiada."); }
              catch { setNotice("Mostre a senha e copie manualmente."); }
            }}><Copy aria-hidden="true" className="size-4" /> Copiar senha</button>
          </div>
          <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
            <Clock3 aria-hidden="true" className="size-4 shrink-0" />
            Válida até {new Date(generated.expiresAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })} (horário de Brasília).
          </p>
          {notice && <p role="status" className="text-sm font-medium text-slate-700">{notice}</p>}
        </div>
      ) : (
        <form id={formId} onSubmit={submit} className="grid gap-4">
          {isPassword ? (
            <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/55 dark:text-amber-200">
              <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              <p><strong className="block">Atenção antes de gerar</strong>A senha atual e as sessões serão invalidadas. O usuário terá 24 horas para entrar no painel e escolher uma nova senha.</p>
            </div>
          ) : (
            <>
              <label className="grid gap-1.5 text-sm font-semibold text-slate-700">Buscar secretaria
                <input value={search} placeholder="Digite o nome da secretaria" disabled={busy}
                  onChange={(event) => { setSearch(event.target.value); setDepartmentId(""); }} className={userDialogInput} />
              </label>
              <label className="grid gap-1.5 text-sm font-semibold text-slate-700">Secretaria de destino
                <select required value={departmentId} disabled={busy || departments.isPending} onChange={(event) => setDepartmentId(event.target.value)}
                  className={`${userDialogInput} scheme-light dark:scheme-dark`}>
                  <option value="">Selecione uma secretaria</option>
                  {departments.data?.departments.map((department) => <option key={department.id} value={department.id}>
                    {department.name}{department.municipality ? ` · ${department.municipality.name}/${department.municipality.state}` : ""}
                  </option>)}
                </select>
              </label>
              {departments.isPending && <p className="text-sm text-slate-600">Buscando secretarias…</p>}
              {departments.isError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">Não foi possível carregar as secretarias.</p>}
              {departments.data?.departments.length === 0 && <p className="text-sm text-slate-600">Nenhuma secretaria ativa encontrada.</p>}
            </>
          )}
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">{error}</p>}
        </form>
      )}
    </UserManagementDialog>
  );
}
