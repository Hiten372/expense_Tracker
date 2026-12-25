import React, { useCallback, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  CircleDollarSign,
  Donut,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { averageLabel, money, months, periodLabel, shiftDate, summarize, today } from "../utils/ledger.js";
import { DateStepper } from "./PageControls.jsx";
import { EmptyState } from "./TransactionTable.jsx";

const metricIcons = {
  balance: Wallet,
  change: BarChart3,
  income: ArrowDownLeft,
  expense: ArrowUpRight,
  opening: CircleDollarSign,
};
const palette = [
  "#175d49",
  "#39a995",
  "#f2a35e",
  "#9b7fea",
  "#79a9f7",
  "#aebad3",
];
const categoryPercent = new Intl.NumberFormat("en-IN", {
  style: "percent",
  maximumFractionDigits: 2,
});

export function Metric({ label, cents, type, description, loading, count }) {
  const Icon = metricIcons[type];
  return (
    <section
      className={
        "metric-card panel " + (type === "balance" ? "hero-metric" : "")
      }
    >
      <span className={"metric-icon " + type}>
        <Icon size={19} aria-hidden="true" />
      </span>
      <h2>{label}</h2>
      {loading ? (
        <span className="metric-skeleton" aria-label="Loading" />
      ) : (
        <strong className={type === "change" || (type === "balance" && cents !== 0)
          ? (cents < 0 ? "negative" : "positive")
          : undefined}>
          {money(cents)}
        </strong>
      )}
      <p>{loading || count == null ? description : averageLabel(cents, count)}</p>
    </section>
  );
}

const shortMoney = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 1,
});
function axisMoney(value) {
  return (
    (value < 0 ? "−" : "") + "₹" + shortMoney.format(Math.abs(value) / 100)
  );
}
function niceStep(value) {
  if (!value) return 0;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const coefficient = value / magnitude;
  return (
    ([1, 2, 2.5, 5, 10].find((candidate) => candidate >= coefficient) || 10) *
    magnitude
  );
}

export function SpendingTrend({ entries, date, range = "Monthly", category, loading }) {
  const [active, setActive] = useState(null);
  const monthly = range === "Monthly";
  const all = range === "All time";
  const length = monthly ? 7 : 4;
  const current = date.slice(0, length);
  const previous = shiftDate(date, range, -1).slice(0, length);
  const totals = new Map();
  for (const entry of entries) {
    if (entry.type !== "expense" || (category && entry.category !== category)) continue;
    if (!all && ![current, previous].includes(entry.date.slice(0, length))) continue;
    const key = entry.date.slice(0, all ? 4 : length + 3);
    totals.set(key, (totals.get(key) ?? 0) + entry.cents);
  }
  if (loading || !totals.size) return null;

  const years = all ? [...totals.keys()].sort() : [];
  const first = Number(years[0]);
  const now = today();
  const series = (all || previous === current ? [current] : [current, previous]).map((prefix, i) => {
    const [year, month] = prefix.split("-").map(Number);
    const count = all ? Number(years.at(-1)) - first + 1
      : monthly ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 12;
    const keys = Array.from({ length: count }, (_, j) =>
      all ? String(first + j) : prefix + "-" + String(j + 1).padStart(2, "0"));
    const end = keys.findLastIndex(key => key <= now || totals.has(key));
    return {
      label: all ? "Expenses" : periodLabel(prefix + (monthly ? "-01" : "-01-01"), range),
      color: i ? "#ed4677" : "#16a6d2",
      count,
      values: keys.slice(0, end + 1).map(key => totals.get(key) ?? 0),
    };
  });
  const values = series.flatMap(line => line.values);
  const step = niceStep((Math.max(0, ...values) - Math.min(0, ...values)) / 4) || 100;
  const low = Math.floor(Math.min(0, ...values) / step) * step;
  const high = Math.ceil(Math.max(0, ...values) / step) * step || (low ? 0 : step);
  const count = Math.max(...series.map(line => line.count));
  const x = i => count === 1 ? 50 : 100 * i / (count - 1);
  const y = value => 100 * (high - value) / (high - low);
  const label = i => all ? first + i : monthly ? i + 1 : months[i];
  const selected = active !== null && active < count ? active : null;
  return (
    <section className="panel spending-trend">
      <div className="panel-heading">
        <div>
          <h2>Spending trend{category && " · " + category}</h2>
          <p>{selected === null ? (all ? "Yearly" : monthly ? "Daily" : "Monthly") + " expenses"
            : (monthly ? "Day " : "") + label(selected)}</p>
        </div>
        <div className="trend-key">
          {series.map(line => <span key={line.label}>
            <i style={{ background: line.color }} />{line.label}
            {selected !== null && <b>{line.values[selected] == null ? "—" : money(line.values[selected])}</b>}
          </span>)}
        </div>
      </div>
      <div className="trend-plot" onPointerLeave={() => setActive(null)}>
        {Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => (
          <div className="trend-grid" key={i} style={{ top: y(low + i * step) + "%" }}>
            <span>{axisMoney(low + i * step)}</span>
          </div>
        ))}
        {series.slice().reverse().map(line => (
          <svg key={line.label} width="100%" height="100%" aria-hidden="true" fill={line.color}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">
              <polyline points={line.values.map((v, i) => x(i) + "," + y(v)).join(" ")}
                fill="none" stroke={line.color} strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
            {line.values.map((v, i) => <circle key={i} cx={x(i) + "%"} cy={y(v) + "%"} r={selected === i ? 5 : 3} />)}
          </svg>
        ))}
        {Array.from({ length: count }, (_, i) => (
          <button key={i} type="button" style={{ left: x(i) + "%", width: (count === 1 ? 100 : 100 / (count - 1)) + "%" }}
            aria-label={[label(i), ...series.map(line => line.label + " " + (line.values[i] == null ? "unavailable" : money(line.values[i])))].join(", ")}
            onPointerEnter={() => setActive(i)} onClick={() => setActive(i)}
            onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
            {(i === count - 1 || (i % Math.ceil(count / 6) === 0 && count - 1 - i >= Math.ceil(count / 6))) && <span>{label(i)}</span>}
          </button>
        ))}
      </div>
    </section>
  );
}

// Keep the curve within adjacent values so it never invents a peak or deficit.
function smoothPath(ys) {
  if (ys.length < 2) return "";
  const slopes = ys.map((y, i) => {
    if (!i) return ys[1] - y;
    if (i === ys.length - 1) return y - ys[i - 1];
    const left = y - ys[i - 1];
    const right = ys[i + 1] - y;
    return left * right > 0 ? (2 * left * right) / (left + right) : 0;
  });
  return ys.map((y, i) => {
    if (!i) return `M 0.5 ${y}`;
    return `C ${i - 1/6} ${ys[i - 1] + slopes[i - 1]/3} ${i + 1/6} ${y - slopes[i]/3} ${i + 0.5} ${y}`;
  }).join(" ");
}

export function CashFlow({
  entries,
  date,
  onMonth,
  loading,
  title = "Cash flow",
  lineChart = false,
  initialMonths = 6,
  acrossYears = false,
  calendarYear = false,
}) {
  const [rollingMonths, setCount] = useState(initialMonths);
  const count = calendarYear ? 12 : rollingMonths;
  const selected = date.slice(0, 7);
  const rolling = !calendarYear && !acrossYears;
  // Keep the selected month in the same column when either month picker moves.
  const [monthsAhead, setMonthsAhead] = useState(0);
  if (!rolling && monthsAhead) setMonthsAhead(0);
  const endDate = shiftDate(date, "Monthly", monthsAhead);
  const windowEnd = monthsAhead && endDate === date ? "2099-12" : endDate.slice(0, 7);
  const positionChart = useCallback((node) => {
    if (!node || !rolling) return;
    const bar = node.querySelector(".chart-column.selected");
    if (!bar) return;
    const bounds = node.getBoundingClientRect();
    const column = bar.getBoundingClientRect();
    if (column.left < bounds.left) node.scrollLeft += column.left - bounds.left;
    if (column.right > bounds.right) node.scrollLeft += column.right - bounds.right;
  }, [rolling, count, windowEnd, selected]);
  const years = [
    ...new Set(entries.map((entry) => entry.date.slice(0, 4))),
  ].sort();
  const series = acrossYears
    ? years.map((key) => ({
        key,
        label: key,
        totals: summarize(
          entries.filter((entry) => entry.date.startsWith(key)),
        ),
      }))
    : Array.from({ length: count }, (_, index) => {
        const [year, month] = (calendarYear ? selected : windowEnd).split("-").map(Number);
        const key = new Date(Date.UTC(year, calendarYear ? index : month - count + index, 1))
          .toISOString()
          .slice(0, 7);
        return {
          key,
          label: months[Number(key.slice(5, 7)) - 1],
          totals: summarize(
            entries.filter((entry) => entry.date.startsWith(key)),
          ),
        };
      }).filter(({ key }) => key >= "2000-01");
  const values = series.flatMap(({ totals }) => [
    totals.income,
    totals.expense,
    ...(lineChart ? [] : [totals.income - totals.expense]),
  ]);
  const positive = Math.max(0, ...values);
  const negative = Math.abs(Math.min(0, ...values));
  const step = Math.max(1, niceStep((positive + negative) / 3));
  const high = Math.ceil(positive / step) * step;
  const low = -Math.ceil(negative / step) * step;
  const span = high - low || 1;
  const netY = series.map(({ totals }) => 100 * (high - (totals.income - totals.expense)) / span);
  const zero = (high / span) * 100;
  const ticks = Array.from(
    { length: Math.round((high - low) / step) + 1 },
    (_, index) => high - index * step,
  );
  const [inspected, setInspected] = useState(null);
  const activeBucket =
    series.find(({ key }) => key === inspected) ||
    series.find(({ key }) => key === selected);
  const showDetails = inspected && activeBucket;

  function selectBucket(key, index) {
    if (rolling) setMonthsAhead(series.length - 1 - index);
    onMonth?.(key.length === 4 ? key + "-01-01" : key + "-01");
  }

  function bar(value, type) {
    return (
      <span
        className={"chart-bar " + type}
        style={{
          height: (Math.abs(value) / span) * 100 + "%",
          top: (value >= 0 ? zero - (value / span) * 100 : zero) + "%",
        }}
      />
    );
  }

  return (
    <section className={lineChart ? "panel cash-panel" : "panel cash-panel cash-combo"}>
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          <p>Income and expenses over time</p>
        </div>
        {!acrossYears && !calendarYear && (
          <select
            className="compact-select"
            aria-label="Cash flow range"
            value={count}
            onChange={(event) => {
              setInspected(null);
              setMonthsAhead(0);
              setCount(Number(event.target.value));
            }}
          >
            <option value="6">6 months</option>
            <option value="12">12 months</option>
          </select>
        )}
      </div>
      {rolling && (
        <div className="cash-navigation" role="group" aria-label="Cash flow month">
          <DateStepper date={date} onChange={onMonth} />
        </div>
      )}
      <div className="chart-legend">
        <span>
          <i className="income" /> Income
        </span>
        <span>
          <i className="expense" /> Expenses
        </span>
        {!lineChart && <span><i className="net" /> Net cash flow</span>}
        {showDetails && (
          <strong className="chart-detail">
            {activeBucket.label} · {money(activeBucket.totals.income)} in ·{" "}
            {money(activeBucket.totals.expense)} out
            {!lineChart && " · " + money(activeBucket.totals.income - activeBucket.totals.expense) + " net"}
          </strong>
        )}
      </div>
      {loading ? (
        <div
          className="chart-loading"
          role="status"
          aria-label="Loading cash flow"
        />
      ) : !positive && !negative ? (
        <EmptyState
          title="No cash flow to show"
          description="Income and expenses will appear here when you record them."
          icon={BarChart3}
        />
      ) : (
        <div
          className="cash-chart"
          ref={positionChart}
        >
          <div className="cash-axis" aria-hidden="true">
            {ticks.map((tick) => (
              <span
                key={tick}
                style={{ top: ((high - tick) / span) * 100 + "%" }}
              >
                {axisMoney(tick)}
              </span>
            ))}
          </div>
          <div
            className="cash-plot"
            style={{ "--buckets": series.length, minWidth: series.length * 48 }}
          >
            {ticks.map((tick) => (
              <span
                className="gridline"
                key={tick}
                style={{ top: ((high - tick) / span) * 100 + "%" }}
                aria-hidden="true"
              />
            ))}
            {series.map(({ key, label, totals }, index) => (
              <button
                key={key}
                aria-pressed={acrossYears ? undefined : key === selected}
                className={
                  "chart-column" + (key === selected ? " selected" : "")
                }
                type="button"
                aria-label={
                  key +
                  ", income " +
                  money(totals.income) +
                  ", expenses " +
                  money(totals.expense) +
                  (lineChart ? "" : ", net cash flow " + money(totals.income - totals.expense))
                }
                title={
                  label +
                  " · " +
                  money(totals.income) +
                  " income · " +
                  money(totals.expense) +
                  " expenses" +
                  (lineChart ? "" : " · " + money(totals.income - totals.expense) + " net")
                }
                onMouseEnter={() => setInspected(key)}
                onMouseLeave={() => setInspected(null)}
                onFocus={() => setInspected(key)}
                onBlur={() => setInspected(null)}
                onClick={() => selectBucket(key, index)}
              >
                {!lineChart && bar(totals.income, "income")}
                {!lineChart && bar(totals.expense, "expense")}
                <span className="chart-month" aria-hidden="true">
                  {label}
                </span>
              </button>
            ))}
            {!lineChart && (
              <svg className="cash-lines" width="100%" height="100%" aria-hidden="true">
                <svg width="100%" height="100%" viewBox={`0 0 ${series.length} 100`} preserveAspectRatio="none" overflow="visible">
                  <path d={smoothPath(netY)} fill="none" stroke="var(--net-line)" strokeWidth="2.5"
                    strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </svg>
                {series.map(({ key }, i) => (key === activeBucket?.key || series.length === 1) && (
                  <circle key={key} cx={100 * (i + 0.5) / series.length + "%"} cy={netY[i] + "%"}
                    r="4" fill="var(--net-line)" stroke="var(--surface)" strokeWidth="1.5" />
                ))}
              </svg>
            )}
            {lineChart && (
              <svg className="cash-lines" width="100%" height="100%" aria-hidden="true">
                {["income", "expense"].map((type) => {
                  const points = series.map(({ key, totals }, index) => ({
                    key,
                    x: ((index + 0.5) / series.length) * 100,
                    y: ((high - totals[type]) / span) * 100,
                  }));
                  return (
                    <g key={type} color={type === "income" ? "var(--green)" : "var(--red)"}>
                      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible">
                        <polyline
                          points={points.map(({ x, y }) => x + "," + y).join(" ")}
                          fill="none" stroke="currentColor" strokeWidth="3"
                          strokeLinejoin="round" vectorEffect="non-scaling-stroke"
                        />
                      </svg>
                      {points.map(({ key, x, y }) => (
                        <circle key={key} cx={x + "%"} cy={y + "%"}
                          r={key === activeBucket?.key ? 5 : 3.5}
                          fill="currentColor" stroke="var(--surface)" strokeWidth="1.5" />
                      ))}
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function CategoryBreakdown({
  base = "",
  entries,
  type = "expense",
  loading,
  onCategory,
  dashboard = false,
  category = "",
  period,
}) {
  const [expanded, setExpanded] = useState(false);
  const grouped = new Map();
  const counts = new Map();
  let count = 0;
  for (const entry of entries) {
    if (entry.type !== type) continue;
    count++;
    counts.set(entry.category, (counts.get(entry.category) || 0) + 1);
    grouped.set(entry.category, (grouped.get(entry.category) || 0) + entry.cents);
  }
  const sorted = [...grouped].sort(
    (a, b) => Math.abs(b[1]) - Math.abs(a[1]) || a[0].localeCompare(b[0]),
  );
  const total = sorted.reduce((sum, [, cents]) => sum + cents, 0);
  const magnitude = sorted.reduce((sum, [, cents]) => sum + Math.abs(cents), 0);
  const chartGroups =
    expanded || sorted.length <= 5
      ? sorted
      : [
          ...sorted.slice(0, 4),
          [
            "Remaining categories",
            sorted
              .slice(4)
              .reduce((sum, [, cents]) => sum + Math.abs(cents), 0),
          ],
        ];
  let angle = 0;
  const slices = chartGroups.map(([, cents], index) => {
    const start = angle;
    angle += (Math.abs(cents) / (magnitude || 1)) * 360;
    return (
      palette[index % palette.length] + " " + start + "deg " + angle + "deg"
    );
  });
  const verb = {
    expense: "spent",
    income: "received",
  }[type];
  const label = {
    expense: "Spending by category",
    income: "Income by category",
  }[type];

  return (
    <section className="panel category-panel">
      <div className="panel-heading">
        <div>
          <h2>{label}</h2>
          <p>
            {!loading && count > 0 && <>{averageLabel(total, count)}<br /></>}
            {dashboard
              ? "A breakdown of your expenses"
              : "Select a category to see its transactions"}
          </p>
        </div>
        {!loading && sorted.length > 0 && (dashboard || expanded || sorted.length > 4) ? (
          <button
            type="button"
            className="category-toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? "Collapse" : "Expand"}
          </button>
        ) : (
          <span className="panel-icon">
            <Donut size={18} aria-hidden="true" />
          </span>
        )}
      </div>
      {loading ? (
        <div
          className="chart-loading donut-loading"
          role="status"
          aria-label="Loading categories"
        />
      ) : !sorted.length ? (
        <EmptyState
          title={
            "No " +
            (type === "expense"
              ? "expenses"
              : "income") +
            " in this period"
          }
          description="Category totals will appear here as you add transactions."
          icon={Donut}
        />
      ) : (
        <div className="category-content">
          <div
            className="donut"
            style={{
              background: magnitude
                ? "conic-gradient(" + slices.join(", ") + ")"
                : undefined,
            }}
          >
            <div className="donut-hole">
              <span>Total {verb}</span>
              <strong>{money(total)}</strong>
            </div>
          </div>
          <div className={expanded ? "category-legend expanded" : "category-legend"}>
            {(dashboard ? chartGroups : sorted).map(([name, cents], index) => {
              const remaining = dashboard && !expanded && sorted.length > 5 && index === 4;
              const color = palette[expanded ? index % palette.length : Math.min(index, 4)];
              const share = magnitude ? Math.abs(cents) / magnitude : 0;
              const percentage =
                share > 0 && share < 0.0001
                  ? "<0.01%"
                  : categoryPercent.format(share);
              const copy = (
                <>
                  <i style={{ background: color }} />
                  <span>
                    {name}
                    {!remaining && <small>{averageLabel(cents, counts.get(name))}</small>}
                  </span>
                  {dashboard && !expanded ? (
                    <strong>{Math.round(share * 100)}%</strong>
                  ) : (
                    <strong className="category-totals">
                      {money(cents)}
                      <small>{percentage}</small>
                    </strong>
                  )}
                </>
              );
              return dashboard ? (
                <Link
                  key={index}
                  title={
                    remaining
                      ? "See all categories"
                      : name + ": " + money(cents)
                  }
                  prefetch
                  href={
                    remaining
                      ? base + "/analytics"
                      : base + "/transactions?" +
                        new URLSearchParams({ category: name, type, period })
                  }
                >
                  {copy}
                </Link>
              ) : (
                <button
                  key={name}
                  type="button"
                  aria-pressed={category === name}
                  title={name + ": " + money(cents)}
                  onClick={() => onCategory(category === name ? "" : name)}
                >
                  {copy}
                </button>
              );
            })}
          </div>
          {sorted.some(([, cents]) => cents < 0) && (
            <p className="category-footnote">
              Shares use absolute category totals.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
