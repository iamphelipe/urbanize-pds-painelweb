"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FilePlus,
  Inbox,
  RefreshCw,
  Send,
  UserCheck,
  XCircle,
} from "lucide-react";

import { LoadingSpinner } from "@/components/LoadingSpinner";
import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  notificationQueryKeys,
} from "@/services/notificationService";
import { useAuthStore } from "@/store/authStore";
import type {
  AppNotification,
  KnownNotificationType,
} from "@/types/notification";

type NotificationFilter = "ALL" | "UNREAD";

const NOTIFICATION_LIMIT = 20;

const notificationIconMap = {
  SERVICE_REQUEST_CREATED: FilePlus,
  SERVICE_REQUEST_ROUTED: Send,
  SERVICE_REQUEST_EXECUTOR_ASSIGNED: UserCheck,
  SERVICE_REQUEST_STATUS_CHANGED: RefreshCw,
  SERVICE_REQUEST_PRIORITY_CHANGED: AlertTriangle,
  SERVICE_REQUEST_COMPLETION_SUBMITTED: ClipboardCheck,
  SERVICE_REQUEST_COMPLETION_REJECTED: XCircle,
} satisfies Record<KnownNotificationType, typeof Bell>;

function getServiceRequestId(notification: AppNotification) {
  const serviceRequestId = notification.data?.serviceRequestId;

  if (typeof serviceRequestId !== "string") {
    return null;
  }

  const trimmedId = serviceRequestId.trim();

  return trimmedId ? trimmedId : null;
}

function formatNotificationDate(createdAt: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(createdAt));
}

function NotificationIcon({ type }: { type: AppNotification["type"] }) {
  const Icon =
    notificationIconMap[type as KnownNotificationType] ?? Bell;

  return <Icon className="h-5 w-5" aria-hidden="true" />;
}

export default function NotificationsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  const [filter, setFilter] = useState<NotificationFilter>("ALL");
  const [page, setPage] = useState(1);

  const userId = user?.id;
  const listParams = {
    page,
    limit: NOTIFICATION_LIMIT,
    unreadOnly: filter === "UNREAD" ? true : undefined,
  };

  const notificationsQuery = useQuery({
    queryKey: userId
      ? notificationQueryKeys.list(userId, listParams)
      : ["notifications", "anonymous", "list", listParams],
    queryFn: () => listNotifications(listParams),
    enabled: Boolean(userId),
  });

  const unreadCountQuery = useQuery({
    queryKey: userId
      ? notificationQueryKeys.unreadCount(userId)
      : ["notifications", "anonymous", "unread-count"],
    queryFn: getUnreadNotificationCount,
    enabled: Boolean(userId),
    refetchOnWindowFocus: true,
    refetchInterval: 30000,
  });

  const markReadMutation = useMutation({
    mutationFn: (variables: { id: string; userId: string }) =>
      markNotificationAsRead(variables.id),
    onSuccess: (_data, variables) => {
      if (useAuthStore.getState().user?.id !== variables.userId) {
        return;
      }

      void queryClient.invalidateQueries({
        queryKey: notificationQueryKeys.lists(variables.userId),
      });
      void queryClient.invalidateQueries({
        queryKey: notificationQueryKeys.unreadCount(variables.userId),
      });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: (variables: { userId: string }) => {
      return markAllNotificationsAsRead().then((data) => ({
        data,
        userId: variables.userId,
      }));
    },
    onSuccess: ({ userId }) => {
      if (useAuthStore.getState().user?.id !== userId) {
        return;
      }

      queryClient.setQueryData(
        notificationQueryKeys.unreadCount(userId),
        { count: 0 },
      );
      void queryClient.invalidateQueries({
        queryKey: notificationQueryKeys.lists(userId),
      });
    },
  });

  const notifications = notificationsQuery.data?.data ?? [];
  const meta = notificationsQuery.data?.meta;
  const unreadCount = unreadCountQuery.data?.count ?? 0;
  const hasUnread = unreadCount > 0;
  const isWaitingForUser = !userId;

  function changeFilter(nextFilter: NotificationFilter) {
    setFilter(nextFilter);
    setPage(1);
  }

  function handleNotificationClick(notification: AppNotification) {
    if (!userId || !user) {
      return;
    }

    const serviceRequestId = getServiceRequestId(notification);

    if (!notification.readAt) {
      markReadMutation.mutate({
        id: notification.id,
        userId,
      });
    }

    if (!serviceRequestId) {
      return;
    }

    const path =
      user.role === "EXECUTOR"
        ? `/dashboard/assigned-requests/${encodeURIComponent(serviceRequestId)}`
        : `/dashboard/requests/${encodeURIComponent(serviceRequestId)}`;

    router.push(path);
  }

  function handleMarkAllAsRead() {
    if (!userId || !hasUnread || markAllReadMutation.isPending) {
      return;
    }

    markAllReadMutation.mutate({ userId });
  }

  return (
    <section className="animate-[fadeIn_0.6s_ease-out]">
      <div className="overflow-hidden rounded-3xl border border-green-100 bg-gradient-to-br from-green-800 via-green-700 to-emerald-600 p-6 text-white shadow-xl shadow-green-900/10 md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-green-100">
              Central do painel
            </p>
            <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold md:text-5xl">
              <Bell className="h-8 w-8 md:h-10 md:w-10" aria-hidden="true" />
              Notificações
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-green-50 md:text-base">
              Acompanhe atualizações importantes das solicitações e volte
              rapidamente para o atendimento relacionado.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/20">
              <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
              {unreadCount} não lida{unreadCount === 1 ? "" : "s"}
            </span>

            <button
              type="button"
              disabled={!hasUnread || markAllReadMutation.isPending}
              onClick={handleMarkAllAsRead}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-green-800 shadow-sm transition hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {markAllReadMutation.isPending ? (
                <LoadingSpinner
                  size="sm"
                  label="Marcando notificações como lidas"
                />
              ) : (
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              )}
              Marcar todas como lidas
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => changeFilter("ALL")}
          className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
            filter === "ALL"
              ? "bg-green-700 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          Todas
        </button>
        <button
          type="button"
          onClick={() => changeFilter("UNREAD")}
          className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
            filter === "UNREAD"
              ? "bg-green-700 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          Não lidas
        </button>
      </div>

      {(isWaitingForUser || notificationsQuery.isLoading) && (
        <div className="flex items-center justify-center py-20">
          <LoadingSpinner label="Carregando notificações" />
        </div>
      )}

      {!isWaitingForUser && notificationsQuery.isError && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Não foi possível carregar suas notificações.
              </p>
              <button
                type="button"
                onClick={() => void notificationsQuery.refetch()}
                className="mt-2 text-sm font-semibold underline underline-offset-4"
              >
                Tentar novamente
              </button>
            </div>
          </div>
        </div>
      )}

      {!isWaitingForUser &&
        !notificationsQuery.isLoading &&
        !notificationsQuery.isError &&
        notifications.length === 0 && (
          <div className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <Bell className="mx-auto h-10 w-10 text-green-600 dark:text-green-300" />
            <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              {filter === "UNREAD"
                ? "Nenhuma notificação não lida"
                : "Nenhuma notificação por aqui"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
              {filter === "UNREAD"
                ? "Tudo em dia. Novas atualizações aparecerão no sino do painel."
                : "Quando houver novidades sobre solicitações, elas aparecerão nesta central."}
            </p>
          </div>
        )}

      {!isWaitingForUser && notifications.length > 0 && (
        <div className="mt-5 space-y-3">
          {notifications.map((notification) => {
            const isUnread = !notification.readAt;
            const serviceRequestId = getServiceRequestId(notification);

            return (
              <button
                key={notification.id}
                type="button"
                onClick={() => handleNotificationClick(notification)}
                className={`group block w-full rounded-2xl border p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-green-200 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-green-100 dark:hover:border-green-800 dark:focus:ring-green-900/50 ${
                  isUnread
                    ? "border-green-200 bg-green-50/70 dark:border-green-900/60 dark:bg-green-950/30"
                    : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div className="flex gap-4">
                  <span
                    className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      isUnread
                        ? "bg-green-700 text-white"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <NotificationIcon type={notification.type} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isUnread && (
                        <span className="rounded-full bg-green-700 px-2.5 py-1 text-xs font-bold text-white">
                          Não lida
                        </span>
                      )}
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {formatNotificationDate(notification.createdAt)}
                      </span>
                    </div>

                    <h2 className="mt-2 font-bold text-slate-900 group-hover:text-green-800 dark:text-white dark:group-hover:text-green-300">
                      {notification.title}
                    </h2>

                    <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                      {notification.message}
                    </p>
                  </div>

                  {serviceRequestId && (
                    <ChevronRight
                      className="mt-3 h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-green-700 dark:group-hover:text-green-300"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Anterior
          </button>

          <span className="text-slate-500 dark:text-slate-400">
            Página{" "}
            <strong className="text-slate-800 dark:text-slate-200">
              {meta.page}
            </strong>{" "}
            de {meta.totalPages}
          </span>

          <button
            type="button"
            disabled={page >= meta.totalPages}
            onClick={() => setPage((current) => current + 1)}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Próxima
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
