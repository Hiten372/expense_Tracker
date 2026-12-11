import React from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { dateText, money, months, summarize, types } from "../utils/ledger.js";

const icons = {
  income: ArrowDownLeft,
  expense: ArrowUpRight,
  transfer: ArrowLeftRight,
};

export function EntryList({
  entries,
  opening,
  loading,
  title = "Activity",
  emptyTitle = "No transactions yet",
  onEdit,
  onDelete,
  onAdd,
  onBack,
  fundName,
}) {
  const days = Object.entries(
    Object.groupBy(entries, (item) => item.date),
  ).sort(([a], [b]) => a.localeCompare(b));
  let balance = opening;
  const groups = days
    .map(([date, items]) => {
      const totals = summarize(items);
      if (balance !== undefined) balance += totals.income - totals.expense;
      return { date, items, totals, balance };
    })
    .reverse();

  return (
    <section className="activity">
      <div className="activity-heading">
        <h2>{title} <span className="activity-count">{entries.length}</span></h2>
        {onBack && (
          <button className="button" onClick={onBack}>
            All categories
          </button>
        )}
      </div>
      {!groups.length && (
        <div className="panel journal-empty">
          <span className="metric-icon purple">
            <BookOpen size={22} />
          </span>
          <h3>{loading ? "Loading transactions…" : emptyTitle}</h3>
          {!loading && onAdd && (
            <>
              <p>Add income or an expense to start tracking this period.</p>
              <button className="button primary" onClick={onAdd}>
                <Plus size={17} />
                Add transaction
              </button>
            </>
          )}
        </div>
      )}
      {groups.map((group) => (
        <article className="panel day-card" key={group.date}>
          <header>
            <h3>{dateText(group.date)}</h3>
            {group.balance !== undefined && (
              <span>
                Balance <strong>{money(group.balance)}</strong>
              </span>
            )}
          </header>
          <div className="day-columns">
            {Object.entries(types).map(([type, label]) => {
              const items = group.items.filter((item) => item.type === type);
              if (!items.length) return null;
              const Icon = icons[type];
              return (
                <section key={type} className={"day-group " + type}>
                  <div className="day-group-title">
                    <span>{label}</span>
                    <strong>{money(group.totals[type])}</strong>
                  </div>
                  {items.map((item) => (
                    <div className="journal-row" key={item.id}>
                      <span className={"entry-icon " + type}>
                        <Icon size={16} />
                      </span>
                      <div>
                        <strong>{item.description}</strong>
                        {(item.description !== item.category ||
                          fundName?.(item.fundId)) && (
                          <small>
                            {[
                              item.description !== item.category
                                ? item.category
                                : "",
                              fundName?.(item.fundId),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </small>
                        )}
                      </div>
                      <span className={"row-value amount-" + type}>{money(item.cents)}</span>
                      <div className="row-actions">
                        <button
                          className="icon-button"
                          aria-label={"Edit " + item.description}
                          onClick={() => onEdit(item)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="icon-button danger"
                          aria-label={"Delete " + item.description}
                          onClick={() => onDelete(item)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </section>
              );
            })}
          </div>
        </article>
      ))}
    </section>
  );
}

export function YearSummary({ entries, opening, year, onMonth }) {
  let balance = opening;
  return (
    <section className="panel year-summary">
      <div className="panel-heading">
        <h2>Monthly balances</h2>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Month</th>
              <th>Income</th>
              <th>Expenses</th>
              <th>Closing balance</th>
            </tr>
          </thead>
          <tbody>
            {months.map((month, index) => {
              const key = year + "-" + String(index + 1).padStart(2, "0");
              const totals = summarize(
                entries.filter((item) => item.date.startsWith(key)),
              );
              balance += totals.income - totals.expense;
              return (
                <tr key={month}>
                  <td>
                    <button className="month-link" onClick={() => onMonth(key)}>
                      {month}
                      <ChevronRight size={14} />
                    </button>
                  </td>
                  <td>{money(totals.income)}</td>
                  <td>{money(totals.expense)}</td>
                  <td>
                    <strong>{money(balance)}</strong>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
