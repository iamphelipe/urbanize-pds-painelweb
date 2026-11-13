import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const officialStates = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");

function loadModule(path, dependencies = {}, fetchMock) {
  const source = readFileSync(path, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const testModule = { exports: {} };
  new Function("module", "exports", "require", "fetch", outputText)(testModule, testModule.exports,
    (id) => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id), fetchMock);
  return testModule.exports;
}

const constants = loadModule("src/constants/brazilianStates.ts");
const validators = loadModule("src/validators/apiValidator.ts", {
  "../constants/brazilianStates": constants,
  "../lib/cpf": loadModule("src/lib/cpf.ts"),
  "./birthDateValidator": loadModule("src/validators/birthDateValidator.ts"),
});

function loadRoute(path, { authenticated = true, validOrigin = true } = {}) {
  const forwarded = [];
  const route = loadModule(path, {
    "next/server": { NextResponse: { json: (body, init) => Response.json(body, init) } },
    "@/validators/apiValidator": validators,
    "@/lib/apiSecurity": {
      requireValidOrigin: async () => validOrigin ? null : new Response(null, { status: 403 }),
      requireAuthToken: async () => authenticated ? { token: "test-token" } : { response: new Response(null, { status: 401 }) },
      parseBackendResponse: async (response) => response.json(),
    },
  }, async (url, init) => {
    forwarded.push({ url, ...init });
    return Response.json(JSON.parse(init.body), { status: init.method === "POST" ? 201 : 200 });
  });
  return { ...route, forwarded };
}

const endpoints = [
  { path: "src/app/api/municipalities/route.ts", method: "POST" },
  { path: "src/app/api/municipalities/[municipalityId]/route.ts", method: "PUT" },
];
const params = { params: Promise.resolve({ municipalityId: "11111111-1111-4111-8111-111111111111" }) };
const request = (method, body) => new Request("https://panel.test/api/municipalities", {
  method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

test("as 27 UFs oficiais são aceitas e normalizadas no cadastro e na edição", () => {
  for (const state of officialStates) {
    const input = ` ${state.toLowerCase()} `;
    assert.equal(validators.municipalityCreateSchema.parse({ name: "Cidade", state: input }).state, state);
    assert.equal(validators.municipalityPayloadSchema.parse({ state: input }).state, state);
  }
  assert.equal(validators.municipalityPayloadSchema.safeParse({ status: "INACTIVE" }).success, true);
});

for (const endpoint of endpoints) {
  test(`RT-D01: ${endpoint.method} rejeita UF inválida com 400 sem encaminhar ao backend`, async () => {
    const route = loadRoute(endpoint.path);
    for (const state of ["XX", "xx", "ZZ", "BR", "12", "G0", "", " ", "G", "GOO", "Goiás", null, 12, {}, []]) {
      const response = await route[endpoint.method](request(endpoint.method, { name: "QA Reteste Valora", state }), params);
      assert.equal(response.status, 400, `Aceitou ${JSON.stringify(state)}`);
    }
    assert.equal(route.forwarded.length, 0);
  });

  test(`${endpoint.method} encaminha UF válida normalizada e mantém autenticação e origem`, async () => {
    const route = loadRoute(endpoint.path);
    const response = await route[endpoint.method](request(endpoint.method, { name: "Goiânia", state: " go " }), params);
    assert.equal(response.status, endpoint.method === "POST" ? 201 : 200);
    assert.equal(JSON.parse(route.forwarded[0].body).state, "GO");
    assert.equal(route.forwarded[0].headers.Authorization, "Bearer test-token");
    for (const [options, expectedStatus] of [[{ authenticated: false }, 401], [{ validOrigin: false }, 403]]) {
      const protectedRoute = loadRoute(endpoint.path, options);
      assert.equal((await protectedRoute[endpoint.method](request(endpoint.method, { name: "Cidade", state: "GO" }), params)).status, expectedStatus);
      assert.equal(protectedRoute.forwarded.length, 0);
    }
  });
}

test("cadastro e edição oferecem somente UFs oficiais e exigem corrigir UF legada inválida", () => {
  const spinner = loadModule("src/components/LoadingSpinner.tsx");
  const { MunicipalityModal } = loadModule("src/components/CreateMunicipalityModal.tsx", {
    "@/components/LoadingSpinner": spinner,
    "@/constants/brazilianStates": constants,
    "@/validators/apiValidator": validators,
  });
  for (const municipality of [null, { id: "old", name: "Cidade", state: "XX" }]) {
    const html = renderToStaticMarkup(React.createElement(MunicipalityModal, {
      open: true, municipality, onClose() {}, async onSubmit() {},
    }));
    const select = html.match(/<select\b[^>]*>[\s\S]*?<\/select>/)?.[0];
    assert.ok(select);
    assert.match(select, /required=""/);
    const options = [...select.matchAll(/<option\b[^>]*value="([A-Z]{2})"/g)].map((match) => match[1]);
    assert.deepEqual(options.sort(), [...officialStates].sort());
    assert.match(select, /<option[^>]*value=""[^>]*selected=""/);
  }
});
