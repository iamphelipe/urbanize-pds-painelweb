import { authenticatedFetch as fetch } from "@/lib/authenticatedFetch";
import { parseClientResponse } from "@/lib/clientResponse";
import type {
  AppNotification,
  NotificationPage,
  NotificationUnreadCount,
} from "@/types/notification";

export interface NotificationListParams {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}

export const notificationQueryKeys = {
  all: (userId: string) => ["notifications", userId] as const,
  lists: (userId: string) =>
    [...notificationQueryKeys.all(userId), "list"] as const,
  list: (userId: string, params: NotificationListParams) =>
    [...notificationQueryKeys.lists(userId), params] as const,
  unreadCount: (userId: string) =>
    [...notificationQueryKeys.all(userId), "unread-count"] as const,
};

export async function listNotifications(params?: NotificationListParams) {
  const searchParams = new URLSearchParams();

  if (params?.page !== undefined) {
    searchParams.set("page", String(params.page));
  }

  if (params?.limit !== undefined) {
    searchParams.set("limit", String(params.limit));
  }

  if (params?.unreadOnly !== undefined) {
    searchParams.set("unreadOnly", String(params.unreadOnly));
  }

  const queryString = searchParams.toString();

  const response = await fetch(
    `/api/notifications${queryString ? `?${queryString}` : ""}`,
  );

  return parseClientResponse<NotificationPage>(
    response,
    "Erro ao listar notificações",
  );
}

export async function getUnreadNotificationCount() {
  const response = await fetch("/api/notifications/unread-count");

  return parseClientResponse<NotificationUnreadCount>(
    response,
    "Erro ao consultar notificações não lidas",
  );
}

export async function markNotificationAsRead(id: string) {
  const response = await fetch(
    `/api/notifications/${encodeURIComponent(id)}/read`,
    {
      method: "PATCH",
    },
  );

  return parseClientResponse<AppNotification>(
    response,
    "Erro ao marcar notificação como lida",
  );
}

export async function markAllNotificationsAsRead() {
  const response = await fetch("/api/notifications/read-all", {
    method: "PATCH",
  });

  return parseClientResponse<{ count: number }>(
    response,
    "Erro ao marcar notificações como lidas",
  );
}
