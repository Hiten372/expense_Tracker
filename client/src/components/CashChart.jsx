import React from "react";
import { months, money, summarize } from "../utils/ledger.js";

export function CashChart({ entries, year, selectedMonth, onMonth, onYear }) {
  const periods = year
    ? months
    : [...new Set(entries.map((item) => item.date.slice(0, 4)))].sort();
  const values = periods.map((label, index) => ({
    label,
    ...summarize(
      entries.filter((item) =>
        year
          ? +item.date.slice(5, 7) === index + 1
          : item.date.startsWith(label),
      ),
    ),
  }));
  const peak = Math.max(
    10000,
    ...values.flatMap((value) => [
      Math.abs(value.income),
      Math.abs(value.expense),
    ]),
  );
  const magnitude = 10 ** (Math.floor(Math.log10(peak)) - 1);
  const limit = Math.ceil(peak / magnitude) * magnitude;
  return (
    <section className="panel chart-panel">
      <div className="panel-heading">
        <div>
          <h2>Cash flow</h2>
          <p>
            {year
              ? "Income and expenses in " + year
              : "Income and expenses by year"}
          </p>
        </div>
        <div className="legend">
          <span>
            <i />
            Income
          </span>
          <span>
            <i />
            Expenses
          </span>
        </div>
      </div>
      {values.length ? (
        <div className="chart">
          <div className="axis">
            {[1, 0.75, 0.5, 0.25, 0].map((scale) => (
              <span key={scale}>{money(Math.round(limit * scale))}</span>
            ))}
          </div>
          <div className="plot">
            <div className="gridlines" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div
              className="bars"
              style={{
                gridTemplateColumns:
                  "repeat(" + values.length + ", minmax(0, 1fr))",
              }}
            >
              {values.map((value, index) => (
                <button
                  key={value.label}
                  className={
                    "bar-group " +
                    (year && +selectedMonth === index + 1 ? "selected" : "")
                  }
                  aria-label={
                    value.label +
                    " income " +
                    money(value.income) +
                    ", expenses " +
                    money(value.expense)
                  }
                  aria-pressed={year && +selectedMonth === index + 1}
                  onClick={() =>
                    year ? onMonth(index + 1) : onYear(value.label)
                  }
                >
                  <span className="bar-pair">
                    <i
                      className={value.income < 0 ? "negative" : ""}
                      style={{
                        height: (Math.abs(value.income) / limit) * 100 + "%",
                      }}
                    />
                    <i
                      className={value.expense < 0 ? "negative" : ""}
                      style={{
                        height: (Math.abs(value.expense) / limit) * 100 + "%",
                      }}
                    />
                  </span>
                  <span className="month-label">{value.label}</span>
                  <span className="chart-tip">
                    {value.label}
                    <br />
                    {money(value.income)} income
                    <br />
                    {money(value.expense)} expenses
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="empty">No transactions to chart.</div>
      )}
    </section>
  );
}
