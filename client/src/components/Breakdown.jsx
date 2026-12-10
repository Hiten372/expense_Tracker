import React from "react";
import { ChevronRight } from "lucide-react";
import { money, summarize, types } from "../utils/ledger.js";

const colors = [
  "#3964d7",
  "#8062cc",
  "#168977",
  "#d47144",
  "#9e5290",
  "#a17a28",
  "#5187a9",
  "#687b42",
];

export function Breakdown({ entries, type, category, onType, onCategory }) {
  const totals = new Map();
  entries
    .filter((item) => item.type === type)
    .forEach((item) => {
      totals.set(item.category, (totals.get(item.category) || 0) + item.cents);
    });
  const groups = [...totals].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const total = groups.reduce((sum, [, value]) => sum + Math.abs(value), 0);
  let offset = 0;
  const segments = groups.flatMap(([, value], index) => {
    if (!value) return [];
    const start = offset;
    offset += (Math.abs(value) / total) * 100;
    return [colors[index % colors.length] + " " + start + "% " + offset + "%"];
  });
  return (
    <section className="panel breakdown">
      <div className="panel-heading">
        <h2>Category breakdown</h2>
      </div>
      <div className="segmented chart-toggle" aria-label="Transaction type">
        {["expense", "income"].map((key) => (
          <button
            key={key}
            aria-pressed={type === key}
            onClick={() => onType(key)}
          >
            {types[key]}
          </button>
        ))}
      </div>
      <div
        className="donut"
        style={{
          background: segments.length
            ? "conic-gradient(" + segments.join(",") + ")"
            : undefined,
        }}
      >
        <div>
          <span>{category || "Total " + types[type].toLowerCase()}</span>
          <strong>
            {money(
              category ? totals.get(category) || 0 : summarize(entries)[type],
            )}
          </strong>
        </div>
      </div>
      <div className="category-list">
        {groups.length ? (
          groups.map(([label, value], index) => (
            <button
              key={label}
              aria-pressed={category === label}
              onClick={() => onCategory(category === label ? "" : label)}
            >
              <span>
                <i style={{ background: colors[index % colors.length] }} />
                {label}
              </span>
              <span>
                {total ? ((100 * Math.abs(value)) / total).toFixed(1) : "0.0"}%
              </span>
              <strong>{money(value)}</strong>
              <ChevronRight size={14} />
            </button>
          ))
        ) : (
          <p>No {types[type].toLowerCase()} recorded for this period.</p>
        )}
      </div>
    </section>
  );
}
