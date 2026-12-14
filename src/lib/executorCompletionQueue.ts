const storageName = "urbanize-executor";
const storeName = "completions";

export interface QueuedExecutorCompletion {
  key: string;
  clientCompletionId: string;
  userId: string;
  requestId: string;
  requestUpdatedAt: string;
  note: string;
  photos: File[];
  createdAt: number;
  blockedReason?: string;
}

export type ExecutorCompletionDraft = Pick<
  QueuedExecutorCompletion, "requestId" | "requestUpdatedAt" | "note" | "photos"
>;

export class CompletionAlreadyQueuedError extends Error {}

function openStorage(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(storageName, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(storeName, { keyPath: "key" })
        .createIndex("userId", "userId");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore, result: (value: T) => void, abort: (error: unknown) => void) => void,
): Promise<T> {
  const db = await openStorage();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      let value: T;
      let cause: unknown;
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(cause ?? tx.error ?? new Error("Armazenamento indisponível."));
      run(tx.objectStore(storeName), (result) => { value = result; }, (error) => {
        cause = error;
        tx.abort();
      });
    });
  } finally {
    db.close();
  }
}

export function listExecutorCompletions(userId: string) {
  return transaction<QueuedExecutorCompletion[]>("readonly", (store, result) => {
    const request = store.index("userId").getAll(userId);
    request.onsuccess = () => result((request.result as QueuedExecutorCompletion[])
      .sort((left, right) => left.createdAt - right.createdAt));
  });
}

export async function queueExecutorCompletion(userId: string, draft: ExecutorCompletionDraft) {
  const entry: QueuedExecutorCompletion = {
    ...draft,
    key: userId + ":" + draft.requestId,
    userId,
    clientCompletionId: crypto.randomUUID(),
    createdAt: Date.now(),
    note: draft.note.trim(),
  };

  await transaction<void>("readwrite", (store, _result, abort) => {
    const request = store.get(entry.key);
    request.onsuccess = () => {
      const existing = request.result as QueuedExecutorCompletion | undefined;
      if (existing && !existing.blockedReason) {
        abort(new CompletionAlreadyQueuedError("Já existe um envio pendente para este serviço."));
        return;
      }
      store.put(entry);
    };
  });

  return entry;
}

// Quando duas abas trabalham na mesma fila, uma tentativa antiga não pode modificar a nova.
export function finishExecutorCompletion(entry: QueuedExecutorCompletion, blockedReason?: string) {
  return transaction<void>("readwrite", (store) => {
    const request = store.get(entry.key);
    request.onsuccess = () => {
      const current = request.result as QueuedExecutorCompletion | undefined;
      if (current?.clientCompletionId !== entry.clientCompletionId) return;
      if (blockedReason) store.put({ ...current, blockedReason });
      else store.delete(entry.key);
    };
  });
}
