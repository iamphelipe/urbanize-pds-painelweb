"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Navigation } from "lucide-react";

import {
  buildGoogleMapsRouteUrl,
  locateRouteOrigin,
  type CoordinateInput,
} from "@/lib/googleMapsRoutes";

interface ServiceRequestRoutesButtonProps {
  latitude: CoordinateInput;
  longitude: CoordinateInput;
  destinationAddress?: string;
  compact?: boolean;
  stopPropagation?: boolean;
}

const invalidDestinationMessage =
  "Não foi possível abrir rotas porque esta solicitação não possui coordenadas válidas.";

interface ServiceRequestRoutesDialogProps {
  latitude: CoordinateInput;
  longitude: CoordinateInput;
  destinationAddress?: string;
  onClose: () => void;
}

function ServiceRequestRoutesDialog({
  latitude,
  longitude,
  destinationAddress,
  onClose,
}: ServiceRequestRoutesDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const addressId = useId();
  const [showManualOrigin, setShowManualOrigin] = useState(false);
  const [manualAddress, setManualAddress] = useState("");
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const start = showManualOrigin ? manualAddress.trim() : "";
  const route = start ? buildGoogleMapsRouteUrl(latitude, longitude, start) : null;
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const locationAttempt = useRef({ id: 0, pending: false });

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const attemptState = locationAttempt.current;
    const previouslyFocusedElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      cancelButtonRef.current?.focus();
    }, 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements =
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );

      if (!focusableElements || focusableElements.length === 0) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      attemptState.id++;
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocusedElement?.focus();
    };
  }, []);

  function handleBackdropMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  async function handleLocate() {
    const state = locationAttempt.current;
    if (state.pending) return;
    const attempt = ++state.id;
    state.pending = true;
    setShowManualOrigin(false);
    setLocationError("");
    setLocating(true);
    try {
      // Aguarde a permissão com o painel em primeiro plano.
      const position = await locateRouteOrigin(navigator.geolocation);
      if (attempt !== state.id) return;

      const currentRoute = buildGoogleMapsRouteUrl(latitude, longitude, position);
      if (!currentRoute.ok) throw new Error("Não foi possível montar a rota para esta solicitação.");

      // A permissão pode demorar mais que a janela de ativação do clique.
      const mapsTab = window.open("about:blank", "_blank");
      if (!mapsTab) {
        window.location.assign(currentRoute.url);
        return;
      }

      mapsTab.opener = null;
      mapsTab.location.replace(currentRoute.url);
      onCloseRef.current();
    } catch (error) {
      if (attempt === state.id) {
        setLocationError(error instanceof Error ? error.message : "Não foi possível obter sua posição.");
      }
    } finally {
      if (attempt === state.id) {
        state.pending = false;
        setLocating(false);
      }
    }
  }

  function handleManualOrigin() {
    locationAttempt.current.id++;
    locationAttempt.current.pending = false;
    setLocating(false);
    setLocationError("");
    setShowManualOrigin(true);
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 px-4 py-6 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]"
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="max-h-[calc(100vh-3rem)] w-full max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-white p-6 shadow-2xl animate-[fadeIn_0.25s_ease-out]"
      >
        <div className="flex items-start gap-4">
          <div
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700"
          >
            <Navigation className="h-6 w-6" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-xl font-bold text-slate-900">
              Abrir rota no Google Maps
            </h2>

            <div
              id={descriptionId}
              className="mt-2 space-y-4 text-sm leading-6 text-slate-600"
            >
              <p><strong>Destino:</strong> {destinationAddress || "Ponto marcado na solicitação"}</p>

              <fieldset className="space-y-2">
                <legend className="sr-only">Origem do deslocamento</legend>

                <button type="button" onClick={handleLocate} disabled={locating}
                  className="flex w-full items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-3 text-left transition hover:border-green-600 focus-visible:ring-4 focus-visible:ring-green-100 disabled:opacity-60 dark:border-green-900 dark:bg-green-950/40">
                  <Navigation className="mt-1 size-4 shrink-0 text-green-700 dark:text-green-300" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold text-slate-800">Minha localização atual</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">Use a posição do dispositivo e abra a rota no Google Maps.</span>
                  </span>
                </button>

                <button type="button" aria-expanded={showManualOrigin} onClick={handleManualOrigin}
                  className="flex w-full items-start gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:bg-slate-50 focus-visible:ring-4 focus-visible:ring-green-100">
                  <span aria-hidden="true" className="mt-1 size-4 shrink-0 rounded-full border border-slate-400" />
                  <span>
                    <span className="block font-semibold text-slate-800">Escolher outra origem</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">Digite o endereço de partida.</span>
                  </span>
                </button>
              </fieldset>

              {locating && <p role="status">Buscando sua posição…</p>}
              {locationError && <p role="alert" className="text-red-700 dark:text-red-300">{locationError}</p>}
              {showManualOrigin && (
                <div>
                  <label htmlFor={addressId} className="font-semibold">Endereço de partida</label>
                  <input id={addressId} value={manualAddress} maxLength={200}
                    onChange={(event) => setManualAddress(event.target.value)}
                    placeholder="Rua, número, bairro e cidade"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200 sm:w-auto"
          >
            Cancelar
          </button>

          {route?.ok && <a
            href={route.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 sm:w-auto"
          >
            <ExternalLink aria-hidden="true" className="h-4 w-4" />
            Abrir Google Maps
          </a>}
        </div>
      </div>
    </div>
  );
}

export function ServiceRequestRoutesButton({
  latitude,
  longitude,
  destinationAddress,
  compact = false,
  stopPropagation = false,
}: ServiceRequestRoutesButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function stopEventPropagation(event: SyntheticEvent) {
    if (stopPropagation) {
      event.stopPropagation();
    }
  }

  function handleOpenOptions(event: SyntheticEvent<HTMLButtonElement>) {
    stopEventPropagation(event);

    const route = buildGoogleMapsRouteUrl(latitude, longitude);

    if (!route.ok) {
      setIsModalOpen(false);
      setErrorMessage(invalidDestinationMessage);
      return;
    }

    setErrorMessage(null);
    setIsModalOpen(true);
  }

  function handleClose() {
    setIsModalOpen(false);
  }

  const buttonClassName = compact
    ? "inline-flex w-full items-center justify-center gap-2 rounded-lg border border-green-700 bg-white px-3 py-2 text-xs font-semibold text-green-700 transition hover:bg-green-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-100"
    : "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-green-700 bg-white px-4 py-3 text-sm font-semibold text-green-700 transition hover:bg-green-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-100 sm:w-auto";

  return (
    <div
      className={compact ? "w-full" : "w-full sm:w-auto"}
      onClick={stopEventPropagation}
      onDoubleClick={stopEventPropagation}
      onMouseDown={stopEventPropagation}
    >
      <button
        type="button"
        onClick={handleOpenOptions}
        className={buttonClassName}
      >
        <Navigation aria-hidden="true" className="h-4 w-4" />
        Rotas
      </button>

      {errorMessage && (
        <p
          role="alert"
          className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium leading-5 text-red-700"
        >
          {errorMessage}
        </p>
      )}

      {isModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <ServiceRequestRoutesDialog
            latitude={latitude}
            longitude={longitude}
            destinationAddress={destinationAddress}
            onClose={handleClose}
          />,
          document.body,
        )}
    </div>
  );
}
