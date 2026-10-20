"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";
import { ServiceRequestRoutesButton } from "@/components/ServiceRequestRoutesButton";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import L, { type LatLngExpression } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";

import { getServiceRequestStatusLabel } from "@/lib/serviceRequestStatus";
import {
  serviceRequestMapStatusColors,
  serviceRequestPriorityLabels,
} from "@/lib/serviceRequestMap";
import { getServiceRequestById } from "@/services/serviceRequestService";
import type {
  ServiceRequestMapItem,
  ServiceRequestStatus,
} from "@/types/serviceRequest";

const BRAZIL_CENTER: LatLngExpression = [-14.235, -51.9253];

function formatCityName(city: string) {
  const normalizedCity = city.trim();

  if (!normalizedCity) {
    return city;
  }

  return (
    normalizedCity.charAt(0).toLocaleUpperCase("pt-BR") +
    normalizedCity.slice(1)
  );
}

function createRequestIcon(status: ServiceRequestStatus) {
  const color = serviceRequestMapStatusColors[status];

  return L.divIcon({
    className: "urbanize-map-pin-container",
    html: `
      <span
        class="urbanize-map-pin"
        style="--urbanize-pin-color: ${color}"
        aria-hidden="true"
      ></span>
    `,
    iconSize: L.point(34, 42),
    iconAnchor: L.point(17, 40),
    popupAnchor: L.point(0, -36),
  });
}

interface MarkerClusterWithCount {
  getChildCount(): number;
}

function createClusterIcon(cluster: MarkerClusterWithCount) {
  return L.divIcon({
    className: "urbanize-map-cluster",
    html: `<span>${cluster.getChildCount()}</span>`,
    iconSize: L.point(48, 48),
  });
}

function MapViewport({ requests }: { requests: ServiceRequestMapItem[] }) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();

    if (requests.length === 0) {
      return;
    }

    const positions = requests.map(
      (request) => [request.latitude, request.longitude] as [number, number],
    );

    if (positions.length === 1) {
      map.setView(positions[0], 16, {
        animate: false,
      });

      return;
    }

    map.fitBounds(L.latLngBounds(positions), {
      animate: false,
      maxZoom: 16,
      padding: [48, 48],
    });
  }, [map, requests]);

  return null;
}

function RequestMarker({ request }: { request: ServiceRequestMapItem }) {
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const icon = useMemo(
    () => createRequestIcon(request.status),
    [request.status],
  );

  const {
    data: details,
    isLoading: isLoadingDetails,
    isError: isDetailsError,
  } = useQuery({
    queryKey: ["service-request", request.id],
    queryFn: () => getServiceRequestById(request.id),
    enabled: isPopupOpen,
    staleTime: 60_000,
  });

  const categoryLabel = request.categoryName || "Sem categoria";

  const cityName = formatCityName(request.city);

  const detailsCityName = details ? formatCityName(details.city) : cityName;

  const priorityLabel = details?.priority
    ? serviceRequestPriorityLabels[details.priority]
    : null;

  const address = details
    ? [details.street, details.complement].filter(Boolean).join(", ")
    : null;

  return (
    <Marker
      position={[request.latitude, request.longitude]}
      icon={icon}
      title={`${categoryLabel} — ${request.district}`}
      eventHandlers={{
        popupopen: () => setIsPopupOpen(true),
        popupclose: () => setIsPopupOpen(false),
      }}
    >
      <Popup minWidth={300} maxWidth={360}>
        <div className="space-y-3">
          <div>
            <p className="text-sm font-bold text-slate-900">{categoryLabel}</p>

            <p className="mt-1 text-xs text-slate-500">
              {request.district}, {cityName}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: serviceRequestMapStatusColors[request.status],
              }}
            />

            <span className="text-xs font-semibold text-slate-700">
              {getServiceRequestStatusLabel(request.status)}
            </span>
          </div>

          <p className="text-xs text-slate-500">
            Registrada em{" "}
            {new Date(request.createdAt).toLocaleDateString("pt-BR")}
          </p>

          {isLoadingDetails && (
            <div className="flex items-center justify-center rounded-xl bg-slate-50 p-3">
              <LoadingSpinner
                size="sm"
                label="Carregando detalhes"
              />
            </div>
          )}

          {isDetailsError && (
            <p className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-600">
              Não foi possível carregar os detalhes adicionais.
            </p>
          )}

          {details && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              {priorityLabel && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">Prioridade</span>

                  <span className="text-xs font-bold text-slate-700">
                    {priorityLabel}
                  </span>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Descrição
                </p>

                <p className="mt-1 line-clamp-3 text-xs text-slate-600">
                  {details.description}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">Endereço</p>

                <p className="mt-1 text-xs text-slate-600">{address}</p>

                <p className="text-xs text-slate-500">
                  {details.district}, {detailsCityName} - {details.state}
                </p>
              </div>

              {details.department?.name && (
                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Secretaria responsável
                  </p>

                  <p className="mt-1 text-xs text-slate-600">
                    {details.department.name}
                  </p>
                </div>
              )}
            </div>
          )}

          <ServiceRequestRoutesButton
            latitude={request.latitude}
            longitude={request.longitude}
            compact
            stopPropagation
          />

          <Link
            href={`/dashboard/requests/${request.id}`}
            className="urbanize-map-details-link flex w-full justify-center rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-800"
          >
            Ver detalhes da solicitação
          </Link>
        </div>
      </Popup>
    </Marker>
  );
}

export default function ServiceRequestsMap({
  requests,
}: {
  requests: ServiceRequestMapItem[];
}) {
  return (
    <div
      role="region"
      aria-label="Mapa das solicitações urbanas"
      className="urbanize-request-map relative z-0 h-[520px] overflow-hidden rounded-2xl lg:h-[620px]"
    >
      <MapContainer
        center={BRAZIL_CENTER}
        zoom={4}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapViewport requests={requests} />

        <MarkerClusterGroup
          chunkedLoading
          maxClusterRadius={56}
          removeOutsideVisibleBounds
          showCoverageOnHover={false}
          spiderfyOnMaxZoom
          iconCreateFunction={createClusterIcon}
        >
          {requests.map((request) => (
            <RequestMarker key={request.id} request={request} />
          ))}
        </MarkerClusterGroup>
      </MapContainer>
    </div>
  );
}
