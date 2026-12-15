import assert from "node:assert/strict";
import test from "node:test";
import { loadInsights } from "../../client/src/services/insights.js";

const entries = [
  { type: "expense", date: "2023-04-01", category: "Shopping", cents: 2000 },
  { type: "expense", date: "2024-03-02", category: "Shopping", cents: 9000 },
  { type: "expense", date: "2024-05-01", category: "Shopping", cents: 1000 },
  { type: "income", date: "2024-03-02", category: "Salary", cents: 20000 },
];
const load = (period) =>
  loadInsights(period, entries, new AbortController().signal);

test("missing monthly endpoint falls back to journal data, other errors propagate", async (t) => {
  let status = 404;
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ insights: [] }, { status }),
  );
  const report = await load("2024-03");
  assert.equal(report.insights.find((i) => i.type === "top").amount, 9000);
  status = 500;
  await assert.rejects(load("2024-03"), { status: 500 });
  status = 200;
  assert.deepEqual(await load("2024-03"), { insights: [] });
});

test("yearly and all-time insights aggregate the selected range without monthly comparisons", async () => {
  for (const [period, total, rate] of [
    ["2024", 10000, 50],
    ["all", 12000, 40],
  ]) {
    const { insights } = await load(period);
    assert.equal(insights.find((i) => i.type === "top").amount, total);
    assert.equal(insights.find((i) => i.type === "rate").percentage, rate);
    assert.ok(
      !insights.some((i) => i.period.previous || i.type === "forecast"),
    );
  }
  assert.deepEqual(await load("2022"), { insights: [] });
});
