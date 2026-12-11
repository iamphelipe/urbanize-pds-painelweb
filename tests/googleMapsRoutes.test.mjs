import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

function loadGoogleMapsRoutesModule() {
  const source = readFileSync("src/lib/googleMapsRoutes.ts", "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const testModule = { exports: {} };
  const loadModule = new Function("module", "exports", outputText);

  loadModule(testModule, testModule.exports);

  return testModule.exports;
}

const { buildGoogleMapsRouteUrl, formatServiceRequestRouteAddress, validateRouteDestination } =
  loadGoogleMapsRoutesModule();

test("coordenadas válidas geram a URL oficial do Google Maps", () => {
  const result = buildGoogleMapsRouteUrl("-16.6864", -49.2643);

  assert.deepEqual(result, {
    ok: true,
    url: "https://www.google.com/maps/dir/?api=1&destination=-16.6864%2C-49.2643&travelmode=driving",
  });
});

test("coordenadas inexistentes não geram rota", () => {
  assert.deepEqual(buildGoogleMapsRouteUrl(undefined, null), {
    ok: false,
    error: "MISSING_DESTINATION",
  });
});

test("latitude fora do intervalo é rejeitada", () => {
  assert.deepEqual(validateRouteDestination(90.1, 10), {
    ok: false,
    error: "INVALID_LATITUDE",
  });
});

test("longitude fora do intervalo é rejeitada", () => {
  assert.deepEqual(validateRouteDestination(10, -180.1), {
    ok: false,
    error: "INVALID_LONGITUDE",
  });
});

test("NaN e Infinity são rejeitados", () => {
  assert.deepEqual(validateRouteDestination(Number.NaN, 10), {
    ok: false,
    error: "INVALID_LATITUDE",
  });
  assert.deepEqual(validateRouteDestination(10, Number.POSITIVE_INFINITY), {
    ok: false,
    error: "INVALID_LONGITUDE",
  });
});

test("a URL omite a origem e não adiciona coordenadas fictícias", () => {
  const result = buildGoogleMapsRouteUrl(-23.5505, -46.6333);

  assert.equal(result.ok, true);

  if (!result.ok) {
    return;
  }

  const url = new URL(result.url);

  assert.equal(url.searchParams.has("origin"), false);
  assert.equal(url.searchParams.get("destination"), "-23.5505,-46.6333");
});

test("usa o endereço da solicitação se não houver coordenadas válidas", () => {
  const address = formatServiceRequestRouteAddress({
    street: " Avenida A & B ", district: "Centro", city: "Goiânia", state: "GO", zipCode: "74000-000",
  });
  const route = buildGoogleMapsRouteUrl(91, undefined, address);
  assert.equal(route.ok, true);
  const url = new URL(route.url);
  assert.equal(url.hostname, "www.google.com");
  assert.equal(url.searchParams.get("destination"), "Avenida A & B, Centro, Goiânia, GO, 74000-000, Brasil");
  assert.equal(url.searchParams.has("origin"), false);
});

test("prioriza o ponto registrado e evita usar apenas a cidade como destino", () => {
  const route = buildGoogleMapsRouteUrl(-16.7, -49.3, "Avenida A, Goiânia, GO");
  assert.equal(new URL(route.url).searchParams.get("destination"), "-16.7,-49.3");
  assert.equal(formatServiceRequestRouteAddress({ city: "Goiânia", state: "GO" }), undefined);
  assert.equal(buildGoogleMapsRouteUrl(undefined, null, " ").ok, false);
  assert.equal(buildGoogleMapsRouteUrl(undefined, null, "ã".repeat(500)).ok, false);
});
