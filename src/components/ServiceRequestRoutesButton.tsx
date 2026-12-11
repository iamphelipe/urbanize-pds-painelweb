"use client";

import { Navigation } from "lucide-react";
import type { SyntheticEvent } from "react";

import { buildGoogleMapsRouteUrl, type CoordinateInput } from "@/lib/googleMapsRoutes";

interface ServiceRequestRoutesButtonProps {
  latitude: CoordinateInput;
  longitude: CoordinateInput;
  destinationAddress?: string;
  compact?: boolean;
  stopPropagation?: boolean;
}

export function ServiceRequestRoutesButton({
  latitude,
  longitude,
  destinationAddress,
  compact = false,
  stopPropagation = false,
}: ServiceRequestRoutesButtonProps) {
  const route = buildGoogleMapsRouteUrl(latitude, longitude, destinationAddress);

  function stopEventPropagation(event: SyntheticEvent) {
    if (stopPropagation) event.stopPropagation();
  }

  if (!route.ok) {
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium leading-5 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
        Rotas indisponíveis: a solicitação não tem localização válida.
      </p>
    );
  }

  const size = compact ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm sm:w-auto";

  return (
    <div
      className={compact ? "w-full" : "w-full sm:w-auto"}
      onClick={stopEventPropagation}
      onDoubleClick={stopEventPropagation}
      onMouseDown={stopEventPropagation}
    >
      <a
        href={route.url}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-green-700 bg-white font-semibold text-green-700 transition hover:bg-green-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-100 dark:border-green-600 dark:text-green-300 ${size}`}
      >
        <Navigation aria-hidden="true" className="h-4 w-4" />
        Rotas <span className="sr-only">no Google Maps (abre em nova aba)</span>
      </a>
    </div>
  );
}
