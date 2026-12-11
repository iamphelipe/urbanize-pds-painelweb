export type CoordinateInput = number | string | null | undefined;

export type GoogleMapsRouteError =
  | "MISSING_DESTINATION"
  | "INVALID_LATITUDE"
  | "INVALID_LONGITUDE"
  | "INVALID_ORIGIN";

export type RouteCoordinates = { latitude: number; longitude: number };

export type ValidatedRouteDestination =
  | {
      ok: true;
      latitude: number;
      longitude: number;
    }
  | {
      ok: false;
      error: GoogleMapsRouteError;
    };

export type GoogleMapsRouteResult =
  | {
      ok: true;
      url: string;
    }
  | {
      ok: false;
      error: GoogleMapsRouteError;
    };

function isMissingCoordinate(value: CoordinateInput) {
  return value === null || value === undefined || value === "";
}

function parseCoordinate(value: CoordinateInput) {
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }

  const parsedValue = typeof value === "number" ? value : Number(value);

  return Number.isFinite(parsedValue) ? parsedValue : null;
}

export function validateRouteDestination(
  latitudeInput: CoordinateInput,
  longitudeInput: CoordinateInput,
): ValidatedRouteDestination {
  if (
    isMissingCoordinate(latitudeInput) ||
    isMissingCoordinate(longitudeInput)
  ) {
    return {
      ok: false,
      error: "MISSING_DESTINATION",
    };
  }

  const latitude = parseCoordinate(latitudeInput);

  if (latitude === null || latitude < -90 || latitude > 90) {
    return {
      ok: false,
      error: "INVALID_LATITUDE",
    };
  }

  const longitude = parseCoordinate(longitudeInput);

  if (longitude === null || longitude < -180 || longitude > 180) {
    return {
      ok: false,
      error: "INVALID_LONGITUDE",
    };
  }

  return {
    ok: true,
    latitude,
    longitude,
  };
}

export function buildGoogleMapsRouteUrl(
  latitudeInput: CoordinateInput,
  longitudeInput: CoordinateInput,
  origin?: RouteCoordinates | string,
): GoogleMapsRouteResult {
  const destination = validateRouteDestination(
    latitudeInput,
    longitudeInput,
  );

  if (!destination.ok) {
    return destination;
  }

  const url = new URL("https://www.google.com/maps/dir/");
  const params = new URLSearchParams({
    api: "1",
    destination: `${destination.latitude},${destination.longitude}`,
    travelmode: "driving",
  });

  if (typeof origin === "string") {
    const address = origin.trim();
    if (address.length < 3 || address.length > 200) {
      return { ok: false, error: "INVALID_ORIGIN" };
    }
    params.set("origin", address);
  } else if (origin) {
    const coordinates = validateRouteDestination(origin.latitude, origin.longitude);
    if (!coordinates.ok) return { ok: false, error: "INVALID_ORIGIN" };
    params.set("origin", `${coordinates.latitude},${coordinates.longitude}`);
  }
  url.search = params.toString();

  return {
    ok: true,
    url: url.toString(),
  };
}

export function locateRouteOrigin(geolocation?: Pick<Geolocation, "getCurrentPosition">) {
  return new Promise<RouteCoordinates & { accuracy: number }>((resolve, reject) => {
    if (!geolocation) {
      reject(new Error("Localização indisponível neste navegador. Informe outro ponto de partida."));
      return;
    }

    geolocation.getCurrentPosition(
      ({ coords }) => {
        const result = validateRouteDestination(coords.latitude, coords.longitude);
        if (!result.ok || !Number.isFinite(coords.accuracy) || coords.accuracy < 0 || coords.accuracy > 150) {
          reject(new Error("A localização está imprecisa. Tente novamente ou informe outro ponto de partida."));
          return;
        }
        resolve({ latitude: result.latitude, longitude: result.longitude, accuracy: coords.accuracy });
      },
      (error) => reject(new Error(
        error.code === 1
          ? "Permissão de localização negada. Libere a localização nas configurações deste site ou escolha outra origem."
          : "Não foi possível obter sua posição. Tente novamente ou informe outro ponto de partida.",
      )),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12_000 },
    );
  });
}
