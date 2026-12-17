import React, { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Car,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  House,
  Pencil,
  Plus,
  ReceiptText,
  ShoppingBag,
  ShoppingBasket,
  Trash2,
  Utensils,
  Wallet,
  Zap,
} from "lucide-react";
import { dateText, money, summarize, types } from "../utils/ledger.js";

const categoryStyles = {
  Groceries: [ShoppingBasket, "mint"],
  "Food and dining": [Utensils, "amber"],
  Transport: [Car, "blue"],
  Housing: [House, "blue"],
  Utilities: [Zap, "violet"],
  Shopping: [ShoppingBag, "pink"],
  Salary: [Wallet, "mint"],
  Freelance: [CircleDollarSign, "mint"],
};
const typeStyles = {
  income: [ArrowDownLeft, "mint"],
  expense: [ArrowUpRight, "pink"],
};
const pageSize = 12;

export function EmptyState({
  title,
  description,
  action,
  onAction,
  icon: Icon = ReceiptText,
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={24} />
      </span>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {onAction && (
        <button className="button" onClick={onAction}>
          {action === "Add transaction" && <Plus size={17} />}
          {action}
        </button>
      )}
    </div>
  );
}

export function TransactionTable({
  entries,
  title = "Transactions",
  subtitle,
  actions,
  loading,
  onEdit,
  onDelete,
  onAdd,
  onClear,
  preview,
  balances,
}) {
  const [page, setPage] = useState(0);
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (preview) return;
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [preview]);
  const ordered = [...entries].sort(
    (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
  );
  const pageCount = Math.max(1, Math.ceil(ordered.length / pageSize));
  const activePage = Math.min(page, pageCount - 1);
  const shown = printing
    ? ordered
    : preview
      ? ordered.slice(0, preview)
      : ordered.slice(activePage * pageSize, (activePage + 1) * pageSize);
  return (
    <section className="panel transaction-panel">
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {actions}
      </div>
      {loading ? (
        <div
          className="loading-rows"
          role="status"
          aria-label="Loading transactions"
        >
          {[1, 2, 3].map((row) => (
            <span key={row} />
          ))}
        </div>
      ) : !shown.length ? (
        <EmptyState
          title={onClear ? "No matching transactions" : "No transactions yet"}
          description={
            onClear
              ? "Try a different search or reset your filters."
              : "Add income or an expense to start tracking this period."
          }
          action={onClear ? "Clear filters" : "Add transaction"}
          onAction={onClear || onAdd}
        />
      ) : (
        <div className="table-wrap">
          <table className="transactions-table">
            <thead>
              <tr>
                <th scope="col">Transaction</th>
                <th scope="col">Category</th>
                <th scope="col">Date</th>
                <th scope="col">Amount</th>
                {balances && (
                  <th scope="col" className="balance-col">
                    Daily balance
                  </th>
                )}
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((item, index) => {
                const [Icon, tone] =
                  categoryStyles[item.category] || typeStyles[item.type];
                const sign =
                  item.type === "income" ? 1 : item.type === "expense" ? -1 : 0;
                const amount = sign ? sign * item.cents : item.cents;
                const label = (sign && amount > 0 ? "+" : "") + money(amount);
                const firstOnDate = shown[index - 1]?.date !== item.date;
                return (
                  <tr key={item.id}>
                    <td>
                      <div className="transaction-name">
                        <span className={"category-icon " + tone}>
                          <Icon size={17} aria-hidden="true" />
                        </span>
                        <div>
                          <strong>{item.description}</strong>
                          <small className="desktop-type">
                            {types[item.type]}
                          </small>
                          <small className="mobile-details">
                            {item.category} · {dateText(item.date)}
                          </small>
                          {firstOnDate && balances?.has(item.date) && (
                            <small className="mobile-details">
                              Day balance {money(balances.get(item.date))}
                            </small>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="category-cell">
                      <span className="category-chip">{item.category}</span>
                    </td>
                    <td className="date-cell">{dateText(item.date)}</td>
                    <td className={"amount " + item.type}>{label}</td>
                    {balances && (
                      <td className="balance-col">
                        {firstOnDate && balances.has(item.date)
                          ? money(balances.get(item.date))
                          : ""}
                      </td>
                    )}
                    <td>
                      {item.pending ? (
                        <small role="status">Saving…</small>
                      ) : (
                        <div className="row-actions">
                          <button
                            className="icon-button"
                            title="Edit transaction"
                            aria-label={"Edit " + item.description}
                            onClick={() => onEdit(item)}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            className="icon-button danger"
                            title="Delete transaction"
                            aria-label={"Delete " + item.description}
                            onClick={() => onDelete(item)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!preview && pageCount > 1 && (
        <div className="pagination">
          <span>
            Page {activePage + 1} of {pageCount}
          </span>
          <button
            className="icon-button"
            aria-label="Previous page"
            disabled={!activePage}
            onClick={() => setPage(activePage - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="icon-button"
            aria-label="Next page"
            disabled={activePage + 1 >= pageCount}
            onClick={() => setPage(activePage + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
}

export function YearSummary({ entries, opening, year, onMonth, months }) {
  let balance = opening;
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Monthly balances</h2>
          <p>Choose a month to review its daily activity.</p>
        </div>
        <BookOpen size={19} />
      </div>
      <div className="table-wrap">
        <table className="summary-table">
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Income</th>
              <th scope="col">Expenses</th>
              <th scope="col">Closing balance</th>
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
                    <button
                      className="text-button"
                      onClick={() => onMonth(key)}
                    >
                      {month}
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
