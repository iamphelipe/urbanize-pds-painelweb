"use client";

import { io, type Socket } from "socket.io-client";

import { authenticatedFetch } from "@/lib/authenticatedFetch";
import { parseClientResponse } from "@/lib/clientResponse";
import type {
  SupportMessage,
  SupportMessageVisibility,
  SupportReadPayload,
  SupportRealtimeSession,
  SupportSocketAck,
  SupportTicketEventPayload,
  SupportTypingPayload,
} from "@/types/support";

interface ServerToClientEvents {
  "support:ticket:created": (payload: SupportTicketEventPayload) => void;
  "support:ticket:updated": (payload: SupportTicketEventPayload) => void;
  "support:ticket:transferred": (payload: SupportTicketEventPayload) => void;
  "support:message:created": (payload: SupportMessage) => void;
  "support:ticket:read": (payload: SupportReadPayload) => void;
  "support:typing": (payload: SupportTypingPayload) => void;
}

interface ClientToServerEvents {
  "support:ticket:join": (
    payload: { ticketId: string },
    acknowledge: (response: SupportSocketAck<{ ticketId: string }>) => void,
  ) => void;
  "support:ticket:leave": (
    payload: { ticketId: string },
    acknowledge: (response: SupportSocketAck<{ ticketId: string }>) => void,
  ) => void;
  "support:message:send": (
    payload: {
      ticketId: string;
      content: string;
      visibility: SupportMessageVisibility;
      clientMessageId: string;
    },
    acknowledge: (response: SupportSocketAck<SupportMessage>) => void,
  ) => void;
  "support:ticket:read": (
    payload: { ticketId: string },
    acknowledge: (
      response: SupportSocketAck<{
        ticketId: string;
        lastReadAt: string;
      }>,
    ) => void,
  ) => void;
  "support:typing": (payload: { ticketId: string }) => void;
}

export type SupportSocket = Socket<
  ServerToClientEvents,
  ClientToServerEvents
>;

async function requestRealtimeSession() {
  const response = await authenticatedFetch("/api/support/realtime-session", {
    method: "POST",
    cache: "no-store",
  });

  return parseClientResponse<SupportRealtimeSession>(
    response,
    "Não foi possível conectar ao atendimento em tempo real",
  );
}

function socketStatusCode(error: Error & { data?: unknown }) {
  if (
    typeof error.data === "object" &&
    error.data !== null &&
    "statusCode" in error.data &&
    typeof error.data.statusCode === "number"
  ) {
    return error.data.statusCode;
  }

  return null;
}

export async function createSupportRealtimeSocket() {
  const initialSession = await requestRealtimeSession();
  const socket: SupportSocket = io(initialSession.realtimeUrl, {
    path: "/socket.io",
    transports: ["websocket"],
    auth: { token: initialSession.token },
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 800,
    reconnectionDelayMax: 5_000,
    timeout: 10_000,
  });

  let active = true;
  let credentialRefresh: Promise<void> | null = null;

  function refreshCredentialAndConnect() {
    if (!active) return Promise.resolve();

    if (!credentialRefresh) {
      credentialRefresh = requestRealtimeSession()
        .then((session) => {
          if (!active) return;

          socket.auth = { token: session.token };
          socket.connect();
        })
        .finally(() => {
          credentialRefresh = null;
        });
    }

    return credentialRefresh;
  }

  socket.on("connect_error", (error) => {
    if (socketStatusCode(error) === 401) {
      void refreshCredentialAndConnect().catch(() => undefined);
    }
  });

  socket.on("disconnect", (reason) => {
    if (reason === "io server disconnect") {
      void refreshCredentialAndConnect().catch(() => undefined);
    }
  });

  return {
    socket,
    dispose() {
      active = false;
      socket.removeAllListeners();
      socket.disconnect();
    },
  };
}

function emitWithAck<T>(
  emit: (acknowledge: (response: SupportSocketAck<T>) => void) => void,
  timeoutMessage: string,
) {
  return new Promise<T>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, 8_000);

    emit((response) => {
      window.clearTimeout(timeout);

      if (response.ok) {
        resolve(response.data);
        return;
      }

      reject(new Error(response.error.message));
    });
  });
}

export function joinSupportTicket(socket: SupportSocket, ticketId: string) {
  return emitWithAck(
    (acknowledge) =>
      socket.emit("support:ticket:join", { ticketId }, acknowledge),
    "Tempo excedido ao abrir a conversa",
  );
}

export function leaveSupportTicket(socket: SupportSocket, ticketId: string) {
  return emitWithAck(
    (acknowledge) =>
      socket.emit("support:ticket:leave", { ticketId }, acknowledge),
    "Tempo excedido ao sair da conversa",
  );
}

export function sendRealtimeSupportMessage(
  socket: SupportSocket,
  payload: {
    ticketId: string;
    content: string;
    visibility: SupportMessageVisibility;
    clientMessageId: string;
  },
) {
  return emitWithAck<SupportMessage>(
    (acknowledge) =>
      socket.emit("support:message:send", payload, acknowledge),
    "A mensagem não foi confirmada em tempo hábil",
  );
}

export function markRealtimeSupportTicketRead(
  socket: SupportSocket,
  ticketId: string,
) {
  return emitWithAck(
    (acknowledge) =>
      socket.emit("support:ticket:read", { ticketId }, acknowledge),
    "Não foi possível confirmar a leitura",
  );
}
