"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import {
  FormEvent,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CircleAlert,
  Clock3,
  LockKeyhole,
  MessageCircleMore,
  RefreshCw,
  Send,
  ShieldCheck,
  TicketCheck,
  UserRound,
} from "lucide-react";

import { SupportStatusBadge } from "@/components/support/SupportStatusBadge";
import { SupportTransferModal } from "@/components/support/SupportTransferModal";
import { useSupportRealtime } from "@/hooks/useSupportRealtime";
import {
  joinSupportTicket,
  leaveSupportTicket,
  markRealtimeSupportTicketRead,
  sendRealtimeSupportMessage,
} from "@/lib/supportRealtime";
import {
  canTransferSupportTicket,
  formatSupportDate,
  getNextSupportStatuses,
  staffOwnsSupportTicket,
  supportCategoryLabels,
  supportScopeLabels,
  terminalSupportStatuses,
} from "@/lib/support";
import {
  claimSupportTicket,
  getSupportTicket,
  listSupportMessages,
  markSupportTicketRead,
  sendSupportMessage,
  transferSupportTicket,
  updateSupportTicketStatus,
} from "@/services/supportService";
import { useAuthStore } from "@/store/authStore";
import type {
  SupportMessage,
  SupportMessageVisibility,
  SupportTicketStatus,
} from "@/types/support";

interface SupportDetailPageProps {
  params: Promise<{ id: string }>;
}

const statusActionLabels: Record<SupportTicketStatus, string> = {
  NEW: "Novo",
  IN_PROGRESS: "Retomar atendimento",
  WAITING_CITIZEN: "Aguardar resposta do cidadão",
  RESOLVED: "Marcar como resolvido",
  CLOSED: "Encerrar atendimento",
  CANCELED: "Cancelar atendimento",
};

function MessageBubble({
  message,
  currentUserId,
}: {
  message: SupportMessage;
  currentUserId?: string;
}) {
  if (message.type === "SYSTEM") {
    return (
      <div className="my-3 flex justify-center">
        <p className="max-w-xl rounded-full bg-slate-100 px-4 py-2 text-center text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-300">
          {message.content}
        </p>
      </div>
    );
  }

  const ownMessage = Boolean(
    currentUserId && message.sender.id === currentUserId,
  );
  const citizenMessage = message.sender.role === "CITIZEN";
  const internalMessage = message.visibility === "INTERNAL";

  return (
    <div className={`flex ${ownMessage ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[88%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[75%] ${
          internalMessage
            ? "border border-amber-200 bg-amber-50 text-amber-950"
            : ownMessage
              ? "rounded-br-md bg-green-700 text-white"
              : citizenMessage
                ? "rounded-bl-md border border-blue-100 bg-blue-50 text-slate-800"
                : "rounded-bl-md border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`text-xs font-bold ${
              ownMessage && !internalMessage
                ? "text-green-50"
                : internalMessage
                  ? "text-amber-800"
                  : "text-slate-500 dark:text-slate-300"
            }`}
          >
            {ownMessage ? "Você" : message.sender.displayName}
          </span>
          {internalMessage && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
              <LockKeyhole className="h-3 w-3" />
              Nota interna
            </span>
          )}
        </div>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed">
          {message.content}
        </p>
        <p
          className={`mt-2 text-right text-[10px] ${
            ownMessage && !internalMessage
              ? "text-green-100"
              : "text-slate-400"
          }`}
        >
          {formatSupportDate(message.createdAt)}
        </p>
      </div>
    </div>
  );
}

export default function SupportDetailPage({ params }: SupportDetailPageProps) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const { socket, status: connectionStatus, reconnect } =
    useSupportRealtime();

  const [message, setMessage] = useState("");
  const [visibility, setVisibility] =
    useState<SupportMessageVisibility>("PUBLIC");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [typingName, setTypingName] = useState("");
  const [citizenLastReadAt, setCitizenLastReadAt] = useState("");

  const messageEndRef = useRef<HTMLDivElement>(null);
  const shouldScrollRef = useRef(true);
  const typingTimeoutRef = useRef<number | null>(null);
  const lastTypingEmitRef = useRef(0);

  const ticketQuery = useQuery({
    queryKey: ["support-ticket", id],
    queryFn: () => getSupportTicket(id),
  });

  const messagesQuery = useInfiniteQuery({
    queryKey: ["support-messages", id],
    queryFn: ({ pageParam }) => listSupportMessages(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.meta.hasMore ? lastPage.meta.nextCursor : undefined,
  });

  const messages = useMemo(
    () =>
      [...(messagesQuery.data?.pages ?? [])]
        .reverse()
        .flatMap((page) => page.data),
    [messagesQuery.data?.pages],
  );

  useEffect(() => {
    if (!shouldScrollRef.current || messages.length === 0) return;

    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
    shouldScrollRef.current = false;
  }, [messages.length]);

  useEffect(() => {
    if (!socket) return;
    const activeSocket = socket;

    function joinConversation() {
      void joinSupportTicket(activeSocket, id).catch((joinError: unknown) => {
        setFeedback({
          type: "error",
          message:
            joinError instanceof Error
              ? joinError.message
              : "Não foi possível entrar na conversa em tempo real.",
        });
      });
    }

    function refreshTicket(payload?: { id: string }) {
      if (payload && payload.id !== id) return;

      void queryClient.invalidateQueries({ queryKey: ["support-ticket", id] });
      void queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    }

    function receiveMessage(receivedMessage: SupportMessage) {
      if (receivedMessage.ticketId !== id) return;

      shouldScrollRef.current = true;
      void queryClient.invalidateQueries({
        queryKey: ["support-messages", id],
      });
      refreshTicket();

      if (activeSocket.connected) {
        void markRealtimeSupportTicketRead(activeSocket, id).catch(
          () => undefined,
        );
      }
    }

    function receiveTyping(payload: {
      ticketId: string;
      displayName: string;
    }) {
      if (payload.ticketId !== id) return;

      setTypingName(payload.displayName);

      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = window.setTimeout(() => {
        setTypingName("");
      }, 2_500);
    }

    function receiveRead(payload: {
      ticketId: string;
      readerRole: string;
      lastReadAt: string;
    }) {
      if (payload.ticketId === id && payload.readerRole === "CITIZEN") {
        setCitizenLastReadAt(payload.lastReadAt);
      }
    }

    activeSocket.on("connect", joinConversation);
    activeSocket.on("support:message:created", receiveMessage);
    activeSocket.on("support:ticket:updated", refreshTicket);
    activeSocket.on("support:ticket:transferred", refreshTicket);
    activeSocket.on("support:typing", receiveTyping);
    activeSocket.on("support:ticket:read", receiveRead);

    if (activeSocket.connected) joinConversation();

    return () => {
      activeSocket.off("connect", joinConversation);
      activeSocket.off("support:message:created", receiveMessage);
      activeSocket.off("support:ticket:updated", refreshTicket);
      activeSocket.off("support:ticket:transferred", refreshTicket);
      activeSocket.off("support:typing", receiveTyping);
      activeSocket.off("support:ticket:read", receiveRead);

      if (activeSocket.connected) {
        void leaveSupportTicket(activeSocket, id).catch(() => undefined);
      }
    };
  }, [id, queryClient, socket]);

  useEffect(() => {
    if (!messagesQuery.isSuccess || messages.length === 0) return;

    const timeout = window.setTimeout(() => {
      if (socket?.connected) {
        void markRealtimeSupportTicketRead(socket, id).catch(() =>
          markSupportTicketRead(id).catch(() => undefined),
        );
      } else {
        void markSupportTicketRead(id).catch(() => undefined);
      }

      void queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    }, 500);

    return () => window.clearTimeout(timeout);
  }, [id, messages.length, messagesQuery.isSuccess, queryClient, socket]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const ticket = ticketQuery.data;
  const ownsTicket = Boolean(ticket && user && staffOwnsSupportTicket(ticket, user));
  const assignedToMe = Boolean(
    ticket?.assignedTo?.id && ticket.assignedTo.id === user?.id,
  );
  const assignedToEligible = Boolean(
    ticket?.assignedTo?.isActive &&
      ticket.assignedTo.accountStatus === "ACTIVE",
  );
  const terminal = Boolean(
    ticket && terminalSupportStatuses.has(ticket.status),
  );
  const canReply = ownsTicket && assignedToMe && !terminal;
  const canClaim = Boolean(
    ticket &&
      user &&
      ownsTicket &&
      !terminal &&
      ticket.assignedTo?.id !== user.id &&
      !assignedToEligible,
  );
  const canTransfer = Boolean(
    ticket && user && canTransferSupportTicket(ticket, user),
  );
  const nextStatuses = ticket ? getNextSupportStatuses(ticket.status) : [];

  const claimMutation = useMutation({
    mutationFn: () => claimSupportTicket(id),
    onSuccess: () => {
      setFeedback({ type: "success", message: "Atendimento assumido." });
      void ticketQuery.refetch();
      void queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Erro ao assumir atendimento.",
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: SupportTicketStatus) =>
      updateSupportTicketStatus(id, status),
    onSuccess: () => {
      setFeedback({ type: "success", message: "Status atualizado." });
      void ticketQuery.refetch();
      void queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Erro ao atualizar status.",
      });
    },
  });

  const transferMutation = useMutation({
    mutationFn: (data: Parameters<typeof transferSupportTicket>[1]) =>
      transferSupportTicket(id, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
      router.push("/dashboard/support");
    },
  });

  const sendMutation = useMutation({
    mutationFn: async (input: {
      content: string;
      visibility: SupportMessageVisibility;
      clientMessageId: string;
    }) => {
      if (socket?.connected) {
        try {
          return await sendRealtimeSupportMessage(socket, {
            ticketId: id,
            ...input,
          });
        } catch {
          // O mesmo clientMessageId torna o fallback REST idempotente.
        }
      }

      return sendSupportMessage(id, input);
    },
    onSuccess: () => {
      setMessage("");
      shouldScrollRef.current = true;
      void queryClient.invalidateQueries({
        queryKey: ["support-messages", id],
      });
      void ticketQuery.refetch();
      void queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Erro ao enviar mensagem.",
      });
    },
  });

  function handleMessageChange(value: string) {
    setMessage(value);

    if (!socket?.connected || !value.trim()) return;

    const now = Date.now();

    if (now - lastTypingEmitRef.current >= 1_200) {
      lastTypingEmitRef.current = now;
      socket.emit("support:typing", { ticketId: id });
    }
  }

  function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = message.trim();

    if (content.length < 5 || !canReply || sendMutation.isPending) return;

    setFeedback(null);
    sendMutation.mutate({
      content,
      visibility,
      clientMessageId: crypto.randomUUID(),
    });
  }

  if (ticketQuery.isLoading || messagesQuery.isLoading || !user) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="h-11 w-11 animate-spin rounded-full border-4 border-green-200 border-t-green-700" />
      </div>
    );
  }

  if (ticketQuery.isError || messagesQuery.isError || !ticket) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
        <CircleAlert className="mx-auto h-10 w-10" />
        <h1 className="mt-4 text-xl font-bold">Atendimento indisponível</h1>
        <p className="mt-2 text-sm">
          Ele pode ter sido encaminhado para outra fila ou não pertencer ao seu
          escopo de acesso.
        </p>
        <Link
          href="/dashboard/support"
          className="mt-5 inline-flex rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Voltar à central
        </Link>
      </div>
    );
  }

  const composerMessage = terminal
    ? "Este atendimento está encerrado e não aceita novas mensagens."
    : !ownsTicket
      ? "Você acompanha este atendimento como Gestor. Encaminhe-o para sua fila antes de responder."
      : ticket.assignedTo && !assignedToMe && assignedToEligible
        ? `Atendimento assumido por ${ticket.assignedTo.name}.`
        : "Assuma o atendimento para responder ao cidadão.";

  return (
    <section className="animate-[fadeIn_0.5s_ease-out]">
      <SupportTransferModal
        open={transferOpen}
        ticket={ticket}
        user={user}
        loading={transferMutation.isPending}
        onClose={() => setTransferOpen(false)}
        onSubmit={async (data) => {
          await transferMutation.mutateAsync(data);
        }}
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/support"
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar à central
        </Link>

        <button
          type="button"
          onClick={reconnect}
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
            connectionStatus === "CONNECTED"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              connectionStatus === "CONNECTED"
                ? "bg-emerald-500"
                : "bg-amber-500"
            }`}
          />
          {connectionStatus === "CONNECTED" ? "Tempo real ativo" : "Reconectar"}
        </button>
      </div>

      {feedback && (
        <div
          className={`mb-5 rounded-2xl border p-4 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {user.role === "MANAGER" && ticket.ownerType === "DEPARTMENT" && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            Você está acompanhando este atendimento como Gestor. A resposta
            permanece com {ticket.responsibleLabel}; se necessário, encaminhe o
            chamado para a Gestão Municipal ou para outra Secretaria.
          </p>
        </div>
      )}

      <div className="grid min-h-[720px] gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-h-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <header className="border-b border-slate-200 px-5 py-5 dark:border-slate-800 md:px-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <SupportStatusBadge status={ticket.status} />
                  <span className="text-xs font-semibold text-slate-400">
                    {ticket.protocol}
                  </span>
                </div>
                <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white md:text-2xl">
                  {supportCategoryLabels[ticket.category]}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  {supportScopeLabels[ticket.scope]} • Responsável: {ticket.responsibleLabel}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {canClaim && (
                  <button
                    type="button"
                    onClick={() => claimMutation.mutate()}
                    disabled={claimMutation.isPending}
                    className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-60"
                  >
                    {claimMutation.isPending ? (
                      <LoadingSpinner
                        size="sm"
                        tone="light"
                        label="Assumindo atendimento"
                      />
                    ) : (
                      "Assumir atendimento"
                    )}
                  </button>
                )}
                {canTransfer && (
                  <button
                    type="button"
                    onClick={() => setTransferOpen(true)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    Encaminhar
                  </button>
                )}
              </div>
            </div>

            {ownsTicket && assignedToMe && nextStatuses.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                {nextStatuses.map((nextStatus) => (
                  <button
                    key={nextStatus}
                    type="button"
                    onClick={() => statusMutation.mutate(nextStatus)}
                    disabled={statusMutation.isPending}
                    className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-60 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {statusActionLabels[nextStatus]}
                  </button>
                ))}
              </div>
            )}
          </header>

          <div className="flex min-h-[420px] flex-1 flex-col bg-slate-50/70 dark:bg-slate-950/40">
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5 md:px-6">
              {messagesQuery.hasNextPage && (
                <div className="flex justify-center pb-2">
                  <button
                    type="button"
                    onClick={() => void messagesQuery.fetchNextPage()}
                    disabled={messagesQuery.isFetchingNextPage}
                    className="inline-flex items-center justify-center rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-60 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                  >
                    {messagesQuery.isFetchingNextPage ? (
                      <LoadingSpinner
                        size="sm"
                        label="Carregando mensagens anteriores"
                      />
                    ) : (
                      "Carregar mensagens anteriores"
                    )}
                  </button>
                </div>
              )}

              {messages.map((supportMessage) => (
                <MessageBubble
                  key={supportMessage.id}
                  message={supportMessage}
                  currentUserId={user.id}
                />
              ))}

              <div ref={messageEndRef} />
            </div>

            <div className="min-h-7 px-5 text-xs text-slate-400 md:px-6">
              {typingName
                ? `${typingName} está digitando...`
                : citizenLastReadAt
                  ? `Cidadão visualizou em ${formatSupportDate(citizenLastReadAt)}`
                  : ""}
            </div>

            <div className="border-t border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:p-5">
              {canReply ? (
                <form onSubmit={handleSend}>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => setVisibility("PUBLIC")}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          visibility === "PUBLIC"
                            ? "bg-white text-green-700 shadow-sm dark:bg-slate-700 dark:text-green-300"
                            : "text-slate-500"
                        }`}
                      >
                        Resposta ao cidadão
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibility("INTERNAL")}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          visibility === "INTERNAL"
                            ? "bg-amber-50 text-amber-700 shadow-sm dark:bg-amber-950/40 dark:text-amber-300"
                            : "text-slate-500"
                        }`}
                      >
                        Nota interna
                      </button>
                    </div>
                    <span className="text-xs text-slate-400">
                      {message.length}/4000
                    </span>
                  </div>

                  <div className="flex items-end gap-3">
                    <textarea
                      value={message}
                      onChange={(event) => handleMessageChange(event.target.value)}
                      rows={3}
                      minLength={5}
                      maxLength={4000}
                      placeholder={
                        visibility === "PUBLIC"
                          ? "Escreva uma orientação para o cidadão..."
                          : "Registre uma observação visível apenas à equipe..."
                      }
                      className={`min-h-[88px] flex-1 resize-none rounded-2xl border px-4 py-3 text-sm outline-none transition focus:ring-4 ${
                        visibility === "INTERNAL"
                          ? "border-amber-200 bg-amber-50 focus:border-amber-500 focus:ring-amber-100"
                          : "border-slate-200 focus:border-green-600 focus:ring-green-100"
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={message.trim().length < 5 || sendMutation.isPending}
                      aria-label="Enviar mensagem"
                      className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-700 text-white shadow-lg shadow-green-900/15 transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {sendMutation.isPending ? (
                        <RefreshCw className="h-5 w-5 animate-spin" />
                      ) : (
                        <Send className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="rounded-2xl bg-slate-50 px-4 py-4 text-center text-sm text-slate-500 dark:bg-slate-800/70 dark:text-slate-300">
                  {composerMessage}
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="space-y-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <TicketCheck className="h-5 w-5 text-green-700" />
              Contexto do atendimento
            </h2>

            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Cidadão
                </dt>
                <dd className="mt-1 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                  <UserRound className="h-4 w-4 text-slate-400" />
                  {ticket.citizen?.name ?? "Cidadão"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Fila responsável
                </dt>
                <dd className="mt-1 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  {ticket.responsibleLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Atendente
                </dt>
                <dd className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
                  {ticket.assignedTo?.name ?? "Ainda não assumido"}
                </dd>
              </div>
              {ticket.municipality && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Município
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
                    {ticket.municipality.name} - {ticket.municipality.state}
                  </dd>
                </div>
              )}
              {ticket.department && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Secretaria
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
                    {ticket.department.name}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Aberto em
                </dt>
                <dd className="mt-1 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                  <Clock3 className="h-4 w-4 text-slate-400" />
                  {formatSupportDate(ticket.createdAt)}
                </dd>
              </div>
            </dl>
          </div>

          {ticket.serviceRequest && (
            <div className="rounded-3xl border border-green-200 bg-green-50 p-5 dark:border-green-900/50 dark:bg-green-950/25">
              <p className="text-xs font-semibold uppercase tracking-wide text-green-700 dark:text-green-300">
                Solicitação relacionada
              </p>
              <h2 className="mt-2 font-bold text-slate-900 dark:text-white">
                {ticket.serviceRequest.categoryName}
              </h2>
              <p className="mt-2 line-clamp-3 text-sm text-slate-600 dark:text-slate-300">
                {ticket.serviceRequest.description}
              </p>
              <Link
                href={`/dashboard/requests/${ticket.serviceRequest.id}`}
                className="mt-4 inline-flex text-sm font-bold text-green-800 underline-offset-4 hover:underline dark:text-green-300"
              >
                Abrir solicitação oficial
              </Link>
              <p className="mt-3 text-xs text-slate-500">
                Alterações no chat não mudam automaticamente o status da
                solicitação.
              </p>
            </div>
          )}

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <MessageCircleMore className="h-5 w-5 text-green-700" />
              Encaminhamentos
            </h2>

            {(ticket.transfers?.length ?? 0) === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                O atendimento ainda não foi encaminhado.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {ticket.transfers?.map((transfer) => (
                  <div
                    key={transfer.id}
                    className="border-l-2 border-green-200 pl-3"
                  >
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {transfer.transferredBy.name}
                    </p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {transfer.reason}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatSupportDate(transfer.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {ticket.status === "RESOLVED" && (
            <div className="rounded-3xl border border-violet-200 bg-violet-50 p-5 text-sm text-violet-800">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <p>
                  O cidadão ainda pode responder. Nesse caso, o atendimento
                  volta automaticamente para “Em atendimento”.
                </p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
