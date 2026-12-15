import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../app.js";
import { createSession } from "../middleware/session.js";
import { calculateInsights, periodFor } from "../services/insights.js";

const row = (date, cents, category = "Shopping", type = "expense") => ({
  date,
  cents,
  category,
  type,
});
const report = (entries, today = "2024-03-14", month = "2024-03") =>
  calculateInsights(entries, periodFor(month, today));
const find = (items, type) => items.find((item) => item.type === type);

test("compares equivalent days, excludes future purchases and computes net savings in paise", () => {
  const items = report([
    row("2024-02-01", 10000, "Pay", "income"),
    row("2024-02-14", 4000),
    row("2024-02-15", 8000),
    row("2024-03-15", 9000),
    row("2024-03-01", 20000, "Pay", "income"),
    row("2024-03-14", 5000),
  ]);
  assert.equal(find(items, "spending").percentage, 25);
  assert.equal(find(items, "savings").amount, 9000);
  assert.equal(find(items, "rate").percentage, 75);
  assert.equal(find(items, "top").amount, 5000);
  assert.equal(find(items, "savings").period.previousEnd, "2024-02-14");
});

test("full months, leap years, shorter prior months, year rollover", () => {
  const completed = periodFor("2024-02", "2024-04-10");
  assert.equal(completed.end, "2024-02-29");
  assert.equal(completed.previousEnd, "2024-01-31");
  assert.equal(periodFor("2024-03", "2024-03-30").comparableEnd, "2024-03-29");
  assert.equal(periodFor("2023-03", "2023-03-30").comparableEnd, "2023-03-28");
  assert.equal(periodFor("2025-01", "2025-01-03").previousEnd, "2024-12-03");
  assert.equal(periodFor("2024-04", "2024-04-30").previousEnd, "2024-03-31");
});

test("transfers, funds, empty history and future months do not fabricate insights", () => {
  assert.deepEqual(
    report([
      row("2024-03-01", 200, "Move", "transfer"),
      { ...row("2024-03-01", 200), fundId: "f" },
    ]),
    [],
  );
  assert.deepEqual(
    report([row("2024-04-01", 200)], "2024-03-20", "2024-04"),
    [],
  );
  const items = report([row("2024-03-14", 200)]);
  for (const type of ["spending", "forecast", "rate", "unusual", "streak"])
    assert.ok(!find(items, type));
});

test("category changes, discretionary estimates and ranked insights", () => {
  const items = report([
    row("2024-02-01", 10000),
    row("2024-02-02", 10000, "Rent"),
    row("2024-03-01", 7000),
    row("2024-03-02", 15000, "Rent"),
  ]);
  const categories = items.filter((item) => item.type === "category");
  assert.deepEqual(
    categories.map((item) => item.percentage),
    [50, -30],
  );
  assert.equal(categories[1].severity, "positive");
  assert.equal(find(items, "top").category, "Rent");
  assert.equal(find(items, "top").percentage, 68.2);
  assert.equal(find(items, "suggestion").amount, 1400);
  assert.match(find(items, "suggestion").description, /₹7 or ₹10.5/);
  assert.ok(
    items.every((item, i) => !i || item.priority >= items[i - 1].priority),
  );
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
});

test("historical outliers require five prior category purchases and low enough dispersion", () => {
  const sample = [100, 105, 100, 95, 100].map((x) => row("2024-01-01", x));
  assert.equal(
    find(report([...sample, row("2024-03-01", 300)]), "unusual").priority,
    1,
  );
  assert.ok(
    !find(report([...sample.slice(1), row("2024-03-01", 300)]), "unusual"),
  );
  const spread = [10, 20, 100, 190, 200].map((x) => row("2024-01-01", x));
  assert.ok(!find(report([...spread, row("2024-03-01", 300)]), "unusual"));
});

test("daily projection, weekend averages and completed no-spend days", () => {
  const rows = ["01", "02", "03", "04"].map((d) => row("2024-03-" + d, 700));
  const items = report(rows);
  assert.equal(find(items, "forecast").amount, 6200);
  assert.equal(find(items, "weekend").percentage, 150);
  assert.equal(find(items, "streak").highlight, "9 days");
  assert.equal(find(items, "frequent").amount, 2800);
  assert.ok(!find(report(rows, "2024-03-06"), "forecast"));
  assert.ok(!find(report(rows, "2024-04-06"), "forecast"));
});

test("subscriptions require three consistent monthly payments", () => {
  const rows = ["01", "02", "03"].map((m) => ({
    ...row("2024-" + m + "-10", 999),
    description: "Music",
  }));
  assert.equal(find(report(rows), "recurring").amount, 999);
  assert.ok(!find(report(rows.slice(1)), "recurring"));
  assert.ok(!find(report([...rows, rows[0]]), "recurring"));
});

test("no invalid percentages when income is zero or prior expenses net to zero", () => {
  const items = report([
    row("2024-02-01", 500),
    row("2024-02-02", -500),
    row("2024-03-01", 1),
  ]);
  assert.ok(!find(items, "spending"));
  assert.ok(!find(items, "rate"));
  assert.ok(
    items.every((i) => i.percentage === null || Number.isFinite(i.percentage)),
  );
});

test("authenticated API scopes history to session owner", async (t) => {
  const session = createSession("test-only".repeat(5));
  const store = {
    insightHistory(owner, from, through) {
      assert.equal(from, "2023-09-01");
      assert.equal(through, "2024-03-31");
      return owner === "one" ? [row("2024-03-01", 1000)] : [];
    },
  };
  const server = createApp(store, session).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const request = (owner, path, body) => {
    const headers = { "Content-Type": "application/json" };
    if (owner)
      session.issue(
        {
          cookie(name, value) {
            headers.cookie = name + "=" + value;
          },
        },
        owner,
      );
    return fetch(
      "http://127.0.0.1:" + server.address().port + "/api/insights" + path,
      { method: body ? "PUT" : "GET", headers, body: JSON.stringify(body) },
    );
  };
  assert.equal((await request(null, "")).status, 401);
  for (const bad of [
    "?month=13",
    "?year=oops",
    "?month=2024-00",
    "?timeZone=oops",
  ]) {
    assert.equal((await request("one", bad)).status, 400);
  }
  const first = await (
    await request("one", "?year=2024&month=3&ownerId=two")
  ).json();
  assert.equal(find(first.insights, "top").amount, 1000);
  const second = await (await request("two", "?month=2024-03")).json();
  assert.deepEqual(second, { month: "2024-03", insights: [] });
});

test("sparse late data is insufficient for a forecast and recurring actions match only that payment", () => {
  const sparse = ["12", "13", "14"].map((day) => row("2024-03-" + day, 200));
  assert.ok(!find(report(sparse), "forecast"));
  const series = ["01", "02", "03"].map((m) => ({
    ...row("2024-" + m + "-12", 100),
    description: "Cinema",
  }));
  assert.deepEqual(find(report(series), "recurring").action.purchase, {
    description: "cinema",
    cents: 100,
  });
});

test("capped comparison omits unmatched days but spending and rate include them", () => {
  const entries = [
    row("2024-02-28", 1000),
    row("2024-03-29", 1200),
    row("2024-03-30", 8800),
    row("2024-03-30", 20000, "Pay", "income"),
  ];
  const items = report(entries, "2024-03-30");
  assert.equal(find(items, "spending").percentage, 20);
  assert.equal(find(items, "top").amount, 10000);
  assert.equal(find(items, "rate").percentage, 50);
  assert.ok(!find(items, "savings"));
});
