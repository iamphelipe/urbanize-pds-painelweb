export type CoordinateInput = number | string | null | undefined;

export type GoogleMapsRouteError =
  | "MISSING_DESTINATION"
  | "INVALID_LATITUDE"
  | "INVALID_LONGITUDE";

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
): GoogleMapsRouteResult {
  const destination = validateRouteDestination(
    latitudeInput,
    longitudeInput,
  );

  if (!destination.ok) {
    return destination;
  }

  const url = new URL("https://www.google.com/maps/dir/");
  url.search = new URLSearchParams({
    api: "1",
    destination: `${destination.latitude},${destination.longitude}`,
    travelmode: "driving",
  }).toString();

  return {
    ok: true,
    url: url.toString(),
  };
}
