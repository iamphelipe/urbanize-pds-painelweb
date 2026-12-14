"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  finishExecutorCompletion,
  listExecutorCompletions,
  queueExecutorCompletion,
  type ExecutorCompletionDraft,
  type QueuedExecutorCompletion,
} from "@/lib/executorCompletionQueue";
import { completeServiceRequest, CompletionSendError } from "@/services/serviceRequestService";

interface CompletionQueueContext {
  entries: QueuedExecutorCompletion[];
  enqueue: (draft: ExecutorCompletionDraft) => Promise<void>;
  discard: (entry: QueuedExecutorCompletion) => Promise<void>;
}

const QueueContext = createContext<CompletionQueueContext | null>(null);
const retryDelayMs = 30_000;

export function useExecutorCompletionQueue() {
  return useContext(QueueContext);
}

export function ExecutorCompletionQueueProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [entries, setEntries] = useState<QueuedExecutorCompletion[]>([]);
  const [lastSent, setLastSent] = useState<string | null>(null);
  const [syncNote, setSyncNote] = useState("");
  const [storageError, setStorageError] = useState(false);
  const trigger = useRef<(() => void) | null>(null);
  const queryClient = useQueryClient();

  const refresh = useCallback(async () => {
    try {
      const saved = await listExecutorCompletions(userId);
      setEntries(saved);
      setStorageError(false);
      return saved;
    } catch {
      setStorageError(true);
      return null;
    }
  }, [userId]);

  const enqueue = useCallback(async (draft: ExecutorCompletionDraft) => {
    await queueExecutorCompletion(userId, draft);
    await refresh();
    trigger.current?.();
  }, [refresh, userId]);

  const discard = useCallback(async (entry: QueuedExecutorCompletion) => {
    if (entry.userId !== userId || !entry.blockedReason) return;
    await finishExecutorCompletion(entry);
    await refresh();
  }, [refresh, userId]);

  useEffect(() => {
    let active = true;
    let syncing = false;
    const stop = new AbortController();

    async function sync() {
      if (!active || syncing) return;
      syncing = true;
      try {
        const saved = await refresh();
        if (!saved || !active || !navigator.onLine) return;

        for (const entry of saved) {
          if (!active || !navigator.onLine) break;
          if (entry.blockedReason) continue;

          try {
            await completeServiceRequest(entry.requestId, {
              photos: entry.photos,
              note: entry.note,
              sync: {
                clientCompletionId: entry.clientCompletionId,
                completionOwnerId: entry.userId,
                requestUpdatedAt: entry.requestUpdatedAt,
              },
            }, AbortSignal.any([stop.signal, AbortSignal.timeout(90_000)]));
          } catch (error) {
            if (!active) return;
            if (!(error instanceof CompletionSendError) ||
                error.status === 401 || error.status === 408 ||
                error.status === 429 || error.status >= 500) {
              setSyncNote(error instanceof CompletionSendError && error.status === 401
                ? "Entre novamente com esta conta para enviar as conclusões salvas."
                : "Não foi possível enviar agora. O painel tentará novamente.");
              break;
            }
            await finishExecutorCompletion(entry, error.message);
            void queryClient.invalidateQueries({ queryKey: ["executor-service-request", entry.requestId] });
            continue;
          }

          if (!active) return;
          await finishExecutorCompletion(entry);
          setLastSent(entry.requestId);
          setSyncNote("");
          void queryClient.invalidateQueries({ queryKey: ["executor-service-request", entry.requestId] });
          void queryClient.invalidateQueries({ queryKey: ["executor-service-request-history", entry.requestId] });
          void queryClient.invalidateQueries({ queryKey: ["executor-assigned-requests"] });
          void queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
        }
      } catch {
        if (active) setStorageError(true);
      } finally {
        if (active) await refresh();
        syncing = false;
      }
    }

    const run = () => { void sync(); };
    trigger.current = run;
    run();
    window.addEventListener("online", run);
    const retryTimer = window.setInterval(run, retryDelayMs);
    return () => {
      active = false;
      stop.abort();
      trigger.current = null;
      window.removeEventListener("online", run);
      window.clearInterval(retryTimer);
    };
  }, [queryClient, refresh]);

  const waiting = entries.filter((entry) => !entry.blockedReason);
  const blocked = entries.filter((entry) => entry.blockedReason);

  return (
    <QueueContext.Provider value={{ entries, enqueue, discard }}>
      {storageError && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          Não foi possível acessar o armazenamento local neste navegador. Não feche a página antes de confirmar o envio.
        </p>
      )}
      {waiting.length > 0 && (
        <div role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Salvo neste dispositivo · Aguardando envio</strong>
          <p>{waiting.length} {waiting.length === 1 ? "conclusão pendente" : "conclusões pendentes"}. {syncNote || "O envio será tentado quando houver conexão e o painel estiver aberto."}</p>
          <button type="button" onClick={() => trigger.current?.()} className="mt-2 font-semibold underline">
            Tentar enviar agora
          </button>
        </div>
      )}
      {blocked.length > 0 && (
        <div role="status" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          <strong>Envios salvos que precisam de atenção</strong>
          <ul className="mt-2 space-y-1">
            {blocked.map((entry) => (
              <li key={entry.key} className="flex flex-wrap gap-2">
                <Link href={`/dashboard/assigned-requests/${entry.requestId}`} className="font-semibold underline">
                  Abrir solicitação
                </Link>
                <span>{entry.blockedReason}</span>
                <button type="button" onClick={() => void discard(entry).catch(() => setStorageError(true))} className="font-semibold underline">
                  Descartar envio salvo
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {lastSent && (
        <div role="status" className="mb-4 flex flex-wrap justify-between gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-800">
          <span>Comprovação enviada para validação da Secretaria. <Link href={`/dashboard/assigned-requests/${lastSent}`} className="underline">Ver solicitação</Link></span>
          <button type="button" onClick={() => setLastSent(null)} className="font-semibold underline">Fechar</button>
        </div>
      )}
      {children}
    </QueueContext.Provider>
  );
}
