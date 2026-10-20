import assert from "node:assert/strict";
import { test } from "node:test";
import ts from "typescript";
import { readFileSync } from "node:fs";
const code = ts.transpileModule(
  readFileSync(
    new URL("../src/lib/managementReportFilters.ts", import.meta.url),
    "utf8",
  ),
  {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;
const { reportPreset, reportQuery, reportFilterError, reportVariation } =
  await import(
    `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
  );
test("calendar presets include today and use São Paulo rather than UTC", () => {
  assert.deepEqual(reportPreset(7, new Date("2026-10-14T01:30:00Z")), {
    startDate: "2026-10-07",
    endDate: "2026-10-13",
  });
  assert.deepEqual(reportPreset(30, new Date("2026-03-01T10:00:00Z")), {
    startDate: "2026-01-31",
    endDate: "2026-03-01",
  });
});
test("query preserves accented names and ampersands without accepting empty filters", () => {
  const query = new URLSearchParams(
    reportQuery({
      startDate: "2026-10-01",
      endDate: "2026-10-13",
      district: "São José & Centro",
      departmentId: "",
    }),
  );
  assert.equal(query.get("district"), "São José & Centro");
  assert.equal(query.has("departmentId"), false);
});
test("invalid, reversed, future or overlong dates are rejected", () => {
  const invalid = [
    { startDate: "2026-02-30", endDate: "2026-03-01" },
    { startDate: "2026-10-14", endDate: "2026-10-13" },
    { startDate: "2025-01-01", endDate: "2026-10-13" },
    { startDate: "2026-10-12", endDate: "2026-10-14" },
  ];
  for (const f of invalid) assert.ok(reportFilterError(f, "2026-10-13"));
  assert.equal(
    reportFilterError(
      { startDate: "2026-10-01", endDate: "2026-10-13" },
      "2026-10-13",
    ),
    null,
  );
});
test("a previous zero has no valid growth denominator", () => {
  assert.equal(reportVariation(10, 0), null);
  assert.equal(reportVariation(15, 10), 50);
  assert.equal(reportVariation(0, 10), -100);
});
