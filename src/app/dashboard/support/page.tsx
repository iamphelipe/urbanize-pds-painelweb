"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Inbox,
  MessageCircleMore,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";

import { SupportStatusBadge } from "@/components/support/SupportStatusBadge";
import { useSupportRealtime } from "@/hooks/useSupportRealtime";
import {
  formatSupportDate,
  supportCategoryLabels,
  supportOwnerLabels,
  supportScopeLabels,
  supportStatusLabels,
} from "@/lib/support";
import { listSupportTickets } from "@/services/supportService";
import type {
  SupportTicketCategory,
  SupportTicketScope,
  SupportTicketStatus,
} from "@/types/support";

type StatusFilter = "ALL" | SupportTicketStatus;
type ScopeFilter = "ALL" | SupportTicketScope;
type CategoryFilter = "ALL" | SupportTicketCategory;

function ConnectionIndicator({
  status,
  onRetry,
}: {
  status: ReturnType<typeof useSupportRealtime>["status"];
  onRetry: () => void;
}) {
  if (status === "CONNECTED") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-50 ring-1 ring-emerald-200/30">
        <span className="h-2 w-2 rounded-full bg-emerald-300" />
        Atualização em tempo real
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onRetry}
      className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
    >
      <RefreshCw
        className={`h-3.5 w-3.5 ${status === "CONNECTING" ? "animate-spin" : ""}`}
      />
      {status === "CONNECTING" ? "Conectando..." : "Reconectar"}
    </button>
  );
}

export default function SupportPage() {
  const queryClient = useQueryClient();
  const { socket, status: connectionStatus, reconnect } =
    useSupportRealtime();

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [scope, setScope] = useState<ScopeFilter>("ALL");
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [mine, setMine] = useState(false);

  const ticketsQuery = useQuery({
    queryKey: [
      "support-tickets",
      { page, search, status, scope, category, mine },
    ],
    queryFn: () =>
      listSupportTickets({
        page,
        limit: 20,
        search: search || undefined,
        status: status === "ALL" ? undefined : status,
        scope: scope === "ALL" ? undefined : scope,
        category: category === "ALL" ? undefined : category,
        mine: mine || undefined,
      }),
  });

  useEffect(() => {
    if (!socket) return;

    function refreshTickets() {
      void queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    }

    socket.on("support:ticket:created", refreshTickets);
    socket.on("support:ticket:updated", refreshTickets);
    socket.on("support:ticket:transferred", refreshTickets);

    return () => {
      socket.off("support:ticket:created", refreshTickets);
      socket.off("support:ticket:updated", refreshTickets);
      socket.off("support:ticket:transferred", refreshTickets);
    };
  }, [queryClient, socket]);

  const tickets = ticketsQuery.data?.data ?? [];
  const meta = ticketsQuery.data?.meta;
  const unreadTotal = tickets.reduce(
    (total, ticket) => total + (ticket.unreadCount ?? 0),
    0,
  );

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function clearFilters() {
    setPage(1);
    setSearchInput("");
    setSearch("");
    setStatus("ALL");
    setScope("ALL");
    setCategory("ALL");
    setMine(false);
  }

  const hasFilters =
    Boolean(search) ||
    status !== "ALL" ||
    scope !== "ALL" ||
    category !== "ALL" ||
    mine;

  return (
    <section className="animate-[fadeIn_0.6s_ease-out]">
      <div className="overflow-hidden rounded-3xl border border-green-100 bg-gradient-to-br from-green-800 via-green-700 to-emerald-600 p-6 text-white shadow-xl shadow-green-900/10 md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-green-100">
              Comunicação com o cidadão
            </p>
            <h1 className="mt-2 text-3xl font-bold md:text-5xl">
              Atendimento e Suporte
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-green-50 md:text-base">
              Acompanhe, assuma e encaminhe cada conversa para o responsável
              correto, sem perder o histórico do atendimento.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ConnectionIndicator status={connectionStatus} onRetry={reconnect} />
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/20">
              <MessageCircleMore className="h-3.5 w-3.5" />
              {unreadTotal} não lida{unreadTotal === 1 ? "" : "s"} nesta página
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
              <Inbox className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Na visualização
              </p>
              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {meta?.total ?? 0}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
              <Clock3 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Novos nesta página
              </p>
              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {tickets.filter((ticket) => ticket.status === "NEW").length}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Meus atendimentos
              </p>
              <button
                type="button"
                onClick={() => {
                  setPage(1);
                  setMine((current) => !current);
                }}
                className="text-sm font-bold text-green-700 transition hover:text-green-800 dark:text-green-300"
              >
                {mine ? "Exibindo somente os meus" : "Filtrar por mim"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <form
          onSubmit={submitSearch}
          className="flex flex-col gap-3 lg:flex-row lg:items-center"
        >
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Buscar atendimento</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              maxLength={80}
              placeholder="Buscar por protocolo ou conteúdo..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
            />
          </label>

          <select
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value as StatusFilter);
            }}
            aria-label="Filtrar por status"
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100"
          >
            <option value="ALL">Todos os status</option>
            {Object.entries(supportStatusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={scope}
            onChange={(event) => {
              setPage(1);
              setScope(event.target.value as ScopeFilter);
            }}
            aria-label="Filtrar por escopo"
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100"
          >
            <option value="ALL">Todos os tipos</option>
            {Object.entries(supportScopeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(event) => {
              setPage(1);
              setCategory(event.target.value as CategoryFilter);
            }}
            aria-label="Filtrar por categoria"
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100"
          >
            <option value="ALL">Todas as categorias</option>
            {Object.entries(supportCategoryLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800"
          >
            <Search className="h-4 w-4" />
            Buscar
          </button>
        </form>
      </div>

      {ticketsQuery.isLoading && (
        <div className="flex items-center justify-center py-20">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-green-200 border-t-green-700" />
        </div>
      )}

      {ticketsQuery.isError && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Não foi possível carregar os atendimentos.</p>
              <button
                type="button"
                onClick={() => void ticketsQuery.refetch()}
                className="mt-2 text-sm font-semibold underline underline-offset-4"
              >
                Tentar novamente
              </button>
            </div>
          </div>
        </div>
      )}

      {!ticketsQuery.isLoading && !ticketsQuery.isError && tickets.length === 0 && (
        <div className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <CheckCircle2 className="mx-auto h-10 w-10 text-green-600" />
          <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
            {hasFilters ? "Nenhum atendimento encontrado" : "Fila em dia"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            {hasFilters
              ? "Tente remover filtros ou pesquisar outro protocolo."
              : "Não há atendimentos disponíveis para o seu perfil neste momento."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
            >
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {tickets.length > 0 && (
        <div className="mt-5 space-y-3">
          {tickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/dashboard/support/${ticket.id}`}
              className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-green-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-green-800"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SupportStatusBadge status={ticket.status} />
                    <span className="text-xs font-semibold text-slate-400">
                      {ticket.protocol}
                    </span>
                    {(ticket.unreadCount ?? 0) > 0 && (
                      <span className="rounded-full bg-green-700 px-2.5 py-1 text-xs font-bold text-white">
                        {ticket.unreadCount} nova{ticket.unreadCount === 1 ? "" : "s"}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h2 className="font-bold text-slate-900 group-hover:text-green-800 dark:text-white dark:group-hover:text-green-300">
                      {supportCategoryLabels[ticket.category]}
                    </h2>
                    {ticket.citizen?.name && (
                      <span className="text-sm text-slate-500">
                        Cidadão: {ticket.citizen.name}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                    {ticket.lastMessage?.content ?? "Atendimento sem prévia disponível."}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col gap-2 text-sm lg:items-end">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {ticket.responsibleLabel || supportOwnerLabels[ticket.ownerType]}
                  </span>
                  <span className="text-xs text-slate-500">
                    {supportScopeLabels[ticket.scope]} • {formatSupportDate(ticket.lastMessageAt)}
                  </span>
                  {ticket.assignedTo?.name && (
                    <span className="text-xs font-medium text-green-700 dark:text-green-300">
                      Com {ticket.assignedTo.name}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </button>
          <span className="text-slate-500">
            Página <strong className="text-slate-800 dark:text-slate-200">{page}</strong> de {meta.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= meta.totalPages}
            onClick={() => setPage((current) => current + 1)}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Próxima
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}
