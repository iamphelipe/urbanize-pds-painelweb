"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";

import {
  getUnreadNotificationCount,
  notificationQueryKeys,
} from "@/services/notificationService";
import { useAuthStore } from "@/store/authStore";

export function NotificationBell() {
  const user = useAuthStore((state) => state.user);

  const unreadCountQuery = useQuery({
    queryKey: user?.id
      ? notificationQueryKeys.unreadCount(user.id)
      : ["notifications", "anonymous", "unread-count"],
    queryFn: getUnreadNotificationCount,
    enabled: Boolean(user?.id),
    refetchOnWindowFocus: true,
    refetchInterval: 30000,
    retry: false,
  });

  const count = unreadCountQuery.isError
    ? 0
    : unreadCountQuery.data?.count ?? 0;
  const hasUnread = count > 0;
  const badgeLabel = count > 99 ? "99+" : String(count);
  const ariaLabel = hasUnread
    ? `Abrir notificações, ${count} não lida${count === 1 ? "" : "s"}`
    : "Abrir notificações";

  return (
    <Link
      href="/dashboard/notifications"
      aria-label={ariaLabel}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-green-700 focus:outline-none focus:ring-4 focus:ring-green-100 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-green-300 dark:focus:ring-green-900/50"
    >
      <Bell className="h-5 w-5" aria-hidden="true" />

      {hasUnread && (
        <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-slate-900">
          {badgeLabel}
        </span>
      )}
    </Link>
  );
}
