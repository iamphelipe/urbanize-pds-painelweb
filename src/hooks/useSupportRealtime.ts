"use client";

import { useCallback, useEffect, useState } from "react";

import {
  createSupportRealtimeSocket,
  type SupportSocket,
} from "@/lib/supportRealtime";

export type SupportConnectionStatus =
  | "CONNECTING"
  | "CONNECTED"
  | "DISCONNECTED"
  | "ERROR";

export function useSupportRealtime() {
  const [socket, setSocket] = useState<SupportSocket | null>(null);
  const [status, setStatus] =
    useState<SupportConnectionStatus>("CONNECTING");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const reconnect = useCallback(() => {
    setStatus("CONNECTING");
    setError("");
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    let mounted = true;
    let dispose: (() => void) | undefined;

    void createSupportRealtimeSocket()
      .then((client) => {
        if (!mounted) {
          client.dispose();
          return;
        }

        dispose = client.dispose;
        setSocket(client.socket);

        client.socket.on("connect", () => {
          if (!mounted) return;
          setStatus("CONNECTED");
          setError("");
        });

        client.socket.on("disconnect", () => {
          if (!mounted) return;
          setStatus("DISCONNECTED");
        });

        client.socket.on("connect_error", (connectionError) => {
          if (!mounted) return;
          setStatus("ERROR");
          setError(
            connectionError.message ||
              "Não foi possível conectar ao atendimento em tempo real",
          );
        });

        client.socket.connect();
      })
      .catch((connectionError: unknown) => {
        if (!mounted) return;

        setStatus("ERROR");
        setError(
          connectionError instanceof Error
            ? connectionError.message
            : "Não foi possível conectar ao atendimento em tempo real",
        );
      });

    return () => {
      mounted = false;
      dispose?.();
      setSocket(null);
    };
  }, [attempt]);

  return {
    socket,
    status,
    error,
    reconnect,
  };
}
