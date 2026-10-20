import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const { outputText } = ts.transpileModule(readFileSync("src/lib/demandEmailLink.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
});
const testModule = { exports: {} };
new Function("module", "exports", outputText)(testModule, testModule.exports);
const { getDemandEmailReturnPath } = testModule.exports;
const id = "a00b1234-1111-2222-3333-444444444444";
const secretaryPath = `/dashboard/requests/${id}`;
const executorPath = `/dashboard/assigned-requests/${id}`;

test("preserves the email destination before and after login for each role", () => {
  for (const path of [secretaryPath, executorPath]) assert.equal(getDemandEmailReturnPath(path), path);
  assert.equal(getDemandEmailReturnPath(secretaryPath, "DEPARTMENT_MANAGER"), secretaryPath);
  assert.equal(getDemandEmailReturnPath(executorPath, "EXECUTOR"), executorPath);
  assert.equal(getDemandEmailReturnPath(secretaryPath, "EXECUTOR"), null);
  assert.equal(getDemandEmailReturnPath(executorPath, "DEPARTMENT_MANAGER"), null);
});

test("rejects external redirects, encoded paths, extra query strings and unsupported routes", () => {
  for (const path of [null, "", "https://example.com", "//example.com", "javascript:alert(1)",
    `${secretaryPath}?next=https://example.com`, `${secretaryPath}/..`,
    `/dashboard/requests/%2F%2Fexample.com`, "/dashboard/users", "/dashboard/requests/not-an-id",
    `/dashboard/requests\\${id}`]) assert.equal(getDemandEmailReturnPath(path), null);
});
