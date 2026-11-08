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

const { buildGoogleMapsRouteUrl, locateRouteOrigin, validateRouteDestination } =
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

test("origem atual e manual são enviadas separadamente do destino da solicitação", () => {
  for (const [origin, expected] of [
    [{ latitude: -16.5, longitude: -49.1 }, "-16.5,-49.1"],
    [" Rua A, 10 & Centro, Goiânia ", "Rua A, 10 & Centro, Goiânia"],
  ]) {
    const result = buildGoogleMapsRouteUrl(-16.7, -49.3, origin);
    assert.equal(result.ok, true);
    const url = new URL(result.url);
    assert.equal(url.hostname, "www.google.com");
    assert.equal(url.searchParams.get("origin"), expected);
    assert.equal(url.searchParams.get("destination"), "-16.7,-49.3");
  }
  assert.equal(buildGoogleMapsRouteUrl(-16, -49, { latitude: 100, longitude: -49 }).error, "INVALID_ORIGIN");
  assert.equal(buildGoogleMapsRouteUrl(-16, -49, " ").error, "INVALID_ORIGIN");
});

test("usa uma posição nova e rejeita GPS impreciso ou permissão negada", async () => {
  const position = (accuracy) => ({
    getCurrentPosition(resolve, _reject, options) {
      assert.equal(options.enableHighAccuracy, true);
      assert.equal(options.maximumAge, 0);
      assert.ok(options.timeout > 0);
      resolve({ coords: { latitude: -16.5, longitude: -49.1, accuracy } });
    },
  });
  assert.deepEqual(await locateRouteOrigin(position(25)), { latitude: -16.5, longitude: -49.1, accuracy: 25 });
  await assert.rejects(locateRouteOrigin(position(250)), /imprecisa/);
  await assert.rejects(locateRouteOrigin({ getCurrentPosition(_resolve, reject) { reject({ code: 1 }); } }), /negada/);
  await assert.rejects(locateRouteOrigin(), /indisponível/);
});
