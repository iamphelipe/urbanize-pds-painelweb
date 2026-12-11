import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
function loadModule(path, dependencies = {}) {
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const testModule = { exports: {} };
  new Function("module", "exports", "require", outputText)(testModule, testModule.exports,
    (id) => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id));
  return testModule.exports;
}

function renderExecutorDetails(priority) {
  const request = {
    id: "request", description: "Solicitação de teste", status: "ASSIGNED_TO_EXECUTOR",
    priority, categoryName: "Iluminação", street: "Rua A", district: "Centro", city: "Goiânia", state: "GO",
    latitude: -16, longitude: -49, createdAt: "2026-10-01T12:00:00.000Z",
  };
  const { default: Page } = loadModule("src/app/dashboard/assigned-requests/[id]/page.tsx", {
    react: { ...React, use: () => ({ id: request.id }) },
    "next/link": { __esModule: true, default: ({ children, ...props }) => React.createElement("a", props, children) },
    "@tanstack/react-query": {
      useQuery: ({ queryKey }) => ({ data: queryKey[0] === "executor-service-request" ? request : [], isLoading: false, isError: false }),
      useQueryClient: () => ({ invalidateQueries() {} }),
      useMutation: () => ({ isPending: false, isError: false, mutate() {} }),
    },
    "@/components/CompletionExecutionDetails": { CompletionExecutionDetails: () => null },
    "@/components/LoadingSpinner": { LoadingSpinner: () => null },
    "@/components/ServiceRequestRoutesButton": { ServiceRequestRoutesButton: () => null },
    "@/lib/googleMapsRoutes": loadModule("src/lib/googleMapsRoutes.ts"),
    "@/components/ConfirmModal": { ConfirmModal: () => null },
    "@/lib/mediaUrl": { getAuthenticatedMediaUrl: (value) => value },
    "@/lib/serviceRequestStatus": loadModule("src/lib/serviceRequestStatus.ts"),
    "@/lib/serviceRequestMap": loadModule("src/lib/serviceRequestMap.ts"),
    "@/services/serviceRequestService": {},
  });
  return renderToStaticMarkup(React.createElement(Page, { params: Promise.resolve({ id: request.id }) }));
}

for (const [priority, label] of [["LOW", "Baixa"], ["NORMAL", "Normal"], ["HIGH", "Alta"], ["URGENT", "Urgente"]]) {
  test(`RT-D02: Executor vê prioridade ${label} no cabeçalho do detalhe, sem controle de edição`, () => {
    const html = renderExecutorDetails(priority);
    const header = html.match(/<section\b[^>]*>[\s\S]*?<\/section>/)?.[0];
    assert.ok(header);
    assert.match(header, new RegExp(`Prioridade: ${label}`));
    assert.doesNotMatch(header, /<(?:select|input|button)\b/);
  });
}

test("Executor usa o mesmo padrão Normal da Secretaria em respostas antigas sem prioridade", () => {
  assert.match(renderExecutorDetails(undefined), /Prioridade: Normal/);
});
