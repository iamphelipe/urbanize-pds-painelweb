import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { QueryClient } from "@tanstack/react-query";

function loadModule(path, dependencies = {}) {
  const source = readFileSync(path, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const testModule = { exports: {} };
  new Function("module", "exports", "require", outputText)(testModule, testModule.exports, (id) => {
    if (id in dependencies) return dependencies[id];
    throw new Error(`Unexpected dependency: ${id}`);
  });
  return testModule.exports;
}

const clientResponse = loadModule("src/lib/clientResponse.ts");
const { ClientResponseError, parseClientResponse } = clientResponse;
const {
  isUnavailableServiceRequestError,
  shouldRetryServiceRequest,
  getServiceRequestFallbackPath,
} = loadModule("src/lib/serviceRequestAccess.ts", { "./clientResponse": clientResponse });

for (const status of [403, 404]) {
  test(`HTTP ${status} is recognized even without a JSON error body`, async () => {
    for (const response of [
      Response.json({ message: "Unavailable" }, { status }),
      new Response("Unavailable", { status }),
    ]) {
      await assert.rejects(parseClientResponse(response, "Fallback"), (error) =>
        error instanceof ClientResponseError && error.status === status &&
        isUnavailableServiceRequestError(error));
    }
  });

  test(`HTTP ${status} is fetched only once by TanStack Query`, async () => {
    const client = new QueryClient();
    let calls = 0;
    try {
      await assert.rejects(client.fetchQuery({
        queryKey: ["service-request", "request", "manager"],
        queryFn: () => { calls++; return parseClientResponse(Response.json({}, { status }), "Unavailable"); },
        retry: shouldRetryServiceRequest,
        retryDelay: 0,
      }), isUnavailableServiceRequestError);
      assert.equal(calls, 1);
    } finally { client.clear(); }
  });
}

test("server failures and connection errors are retried and never treated as unavailable", async () => {
  for (const error of [new ClientResponseError(500, "Server failure"), new TypeError("Failed to fetch")]) {
    assert.equal(isUnavailableServiceRequestError(error), false);
    const client = new QueryClient();
    let calls = 0;
    try {
      await assert.rejects(client.fetchQuery({
        queryKey: ["failure"],
        queryFn: async () => { calls++; throw error; },
        retry: shouldRetryServiceRequest,
        retryDelay: 0,
      }), (actual) => actual === error);
      assert.equal(calls, 4);
    } finally { client.clear(); }
  }
});

test("valid responses are preserved and malformed success responses remain real errors", async () => {
  assert.deepEqual(await parseClientResponse(Response.json({ id: "request" }), "Fallback"), { id: "request" });
  await assert.rejects(parseClientResponse(new Response("not JSON"), "Fallback"), (error) =>
    !isUnavailableServiceRequestError(error));
});

test("403 text in an unexpected error is not sufficient to trigger a redirect", () => {
  assert.equal(isUnavailableServiceRequestError(new Error("403 unavailable")), false);
  assert.equal(isUnavailableServiceRequestError(new ClientResponseError(401, "Expired session")), false);
});

test("manager returns to Dashboard and secretariat returns to its requests page", () => {
  assert.equal(getServiceRequestFallbackPath("MANAGER"), "/dashboard");
  assert.equal(getServiceRequestFallbackPath("ADMIN"), "/dashboard");
  assert.equal(getServiceRequestFallbackPath("EXECUTOR"), "/dashboard");
  assert.equal(getServiceRequestFallbackPath("DEPARTMENT_MANAGER"), "/dashboard/requests");
});
