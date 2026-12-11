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
  type RouteCoordinates,
} from "@/lib/googleMapsRoutes";

type RouteOrigin = "CURRENT_LOCATION" | "MANUAL";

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
  const originName = useId();
  const addressId = useId();
  const [origin, setOrigin] = useState<RouteOrigin>("CURRENT_LOCATION");
  const [manualAddress, setManualAddress] = useState("");
  const [position, setPosition] = useState<(RouteCoordinates & { accuracy: number }) | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const start = origin === "MANUAL" ? manualAddress.trim() : position;
  const route = start ? buildGoogleMapsRouteUrl(latitude, longitude, start) : null;
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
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
    setPosition(null);
    setLocationError("");
    setLocating(true);
    try {
      setPosition(await locateRouteOrigin(navigator.geolocation));
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : "Não foi possível obter sua posição.");
    } finally {
      setLocating(false);
    }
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

                <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-3 transition hover:bg-slate-50">
                  <input
                    type="radio"
                    name={originName}
                    value="CURRENT_LOCATION"
                    checked={origin === "CURRENT_LOCATION"}
                    onChange={() => setOrigin("CURRENT_LOCATION")}
                    className="mt-1 h-4 w-4 accent-green-700"
                  />

                  <span>
                    <span className="block font-semibold text-slate-800">
                      Minha localização atual
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      Use a posição do dispositivo, com sua permissão.
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-3 transition hover:bg-slate-50">
                  <input
                    type="radio"
                    name={originName}
                    value="MANUAL"
                    checked={origin === "MANUAL"}
                    onChange={() => setOrigin("MANUAL")}
                    className="mt-1 h-4 w-4 accent-green-700"
                  />

                  <span>
                    <span className="block font-semibold text-slate-800">
                      Escolher outra origem
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      Digite o endereço de partida.
                    </span>
                  </span>
                </label>
              </fieldset>

              {origin === "CURRENT_LOCATION" ? (
                <div className="space-y-2">
                  <button type="button" onClick={handleLocate} disabled={locating}
                    className="rounded-xl border border-blue-500 px-3 py-2 text-sm font-semibold text-blue-700 disabled:opacity-50">
                    {locating ? "Buscando posição…" : "Localizar minha posição"}
                  </button>
                  {position && <p role="status">Posição obtida (precisão estimada: {Math.ceil(position.accuracy)} m).</p>}
                  {locationError && <p role="alert" className="text-red-700">{locationError}</p>}
                </div>
              ) : (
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
