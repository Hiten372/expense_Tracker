import React, { useEffect, useState } from "react";
import { BarChart3, BookOpen, Landmark, LogOut, Search, Wallet, X } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { TransactionDialog } from "../components/TransactionDialog.jsx";
import { useAuth } from '../services/auth.jsx';
import { api } from "../services/api.js";
import { dateText, money, today } from "../utils/ledger.js";

const links = [
  { to: "/", label: "Journal", icon: BookOpen },
  { to: "/charts", label: "Charts", icon: BarChart3 },
  { to: "/funds", label: "Funds", icon: Landmark },
  { to: "/search", label: "Search", icon: Search },
];

export function LedgerLayout() {
  const { user, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [date, setDate] = useState(today);
  const [entries, setEntries] = useState([]);
  const [funds, setFunds] = useState([]);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let active = true;
    const reportError = (error) => {
      if (active) setNotice({ error: true, text: error.message });
    };
    Promise.allSettled([
      api("/transactions")
        .then((result) => {
          if (active) setEntries(result.entries);
        })
        .catch(reportError),
      api("/funds")
        .then((result) => {
          if (active) setFunds(result.funds);
        })
        .catch(reportError),
    ]).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  function saved(item) {
    setEntries((items) => [
      ...items.filter((entry) => entry.id !== item.id),
      item,
    ]);
    setDate(item.date);
    setNotice({
      text: editing.item ? "Transaction updated." : "Transaction added.",
    });
    setEditing(null);
  }
  async function remove() {
    setBusy(true);
    try {
      await api("/transactions/" + encodeURIComponent(deleting.id), {
        method: "DELETE",
      });
      setEntries((items) => items.filter((item) => item.id !== deleting.id));
      setDeleting(null);
      setNotice({ text: "Transaction deleted." });
    } catch (error) {
      setDeleting(null);
      setNotice({ error: true, text: error.message });
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    setSigningOut(true);
    try {
      await logout();
    } catch (error) {
      setNotice({ error: true, text: error.message });
      setSigningOut(false);
    }
  }
  function createFund(fund) {
    setFunds((items) =>
      [...items, fund].sort((a, b) => a.name.localeCompare(b.name)),
    );
    setNotice({ text: "Fund created." });
  }

  const context = {
    date,
    setDate,
    funds,
    loading,
    createFund,
    journalEntries: entries.filter((item) => !item.fundId),
    fundEntries: entries.filter((item) => Boolean(item.fundId)),
    addTransaction: (defaultDate = today(), fundId = "") =>
      setEditing({ defaultDate, fundId }),
    listProps: {
      onEdit: (item) =>
        setEditing({ item, defaultDate: item.date, fundId: item.fundId || "" }),
      onDelete: setDeleting,
      fundName: (id) => funds.find((fund) => fund.id === id)?.name,
    },
  };

  return (
    <div className="min-h-dvh bg-[#f4f7f6] text-slate-900 lg:grid lg:grid-cols-[224px_minmax(0,1fr)] print:block print:bg-white">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:m-2 focus:rounded-lg focus:bg-white focus:p-3"
        href="#ledger-main"
      >
        Skip to content
      </a>
      <aside className="flex border-b border-slate-200/80 bg-white px-4 py-3 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r lg:p-5 print:hidden">
        <Link
          to="/"
          className="inline-flex items-center gap-3 self-start rounded-xl lg:px-2 lg:py-2"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-teal-800 text-white">
            <Wallet size={21} />
          </span>
          <span className="text-xl font-bold tracking-tight">Ledger</span>
        </Link>
        <button className="button ml-auto lg:hidden" disabled={signingOut} onClick={signOut}>
          <LogOut size={16} aria-hidden="true" />Sign out
        </button>
        <nav
          aria-label="Main navigation"
          className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-slate-200 bg-white/95 px-2 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] backdrop-blur-sm lg:static lg:mt-10 lg:flex lg:flex-col lg:gap-1 lg:border-0 lg:p-0"
        >
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              end
              to={to}
              className={({ isActive }) =>
                "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold transition lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-sm " +
                (isActive
                  ? "bg-teal-50 text-teal-900"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900")
              }
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden min-w-0 flex-col gap-2 border-t border-slate-200 pt-4 text-sm text-slate-600 lg:flex">
          <span className="truncate" title={user.email}>{user.email}</span>
          <button className="button self-start" disabled={signingOut} onClick={signOut}>
            <LogOut size={16} aria-hidden="true" />Sign out
          </button>
        </div>
      </aside>

      <main
        id="ledger-main"
        tabIndex={-1}
        className="mx-auto w-full min-w-0 max-w-[90rem] px-4 pt-6 pb-24 sm:px-7 lg:px-10 lg:pt-9 lg:pb-10 print:max-w-none print:p-0"
      >
        {notice && (
          <div
            role={notice.error ? "alert" : "status"}
            className={
              "mb-4 flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm " +
              (notice.error
                ? "border-red-200 bg-red-50 text-red-800"
                : "border-teal-200 bg-teal-50 text-teal-900") +
              " print:hidden"
            }
          >
            {notice.text}
            <button
              className="icon-button"
              aria-label="Dismiss message"
              onClick={() => setNotice(null)}
            >
              <X size={16} />
            </button>
          </div>
        )}
        <Outlet context={context} />
      </main>

      {editing && (
        <TransactionDialog
          transaction={editing.item}
          defaultDate={editing.defaultDate}
          entries={entries}
          funds={funds}
          defaultFundId={editing.fundId}
          onClose={() => setEditing(null)}
          onSaved={saved}
        />
      )}
      {deleting && (
        <dialog
          aria-label="Delete transaction"
          className="print:hidden"
          ref={(element) => {
            if (element && !element.open) element.showModal();
          }}
          onCancel={(event) => {
            event.preventDefault();
            if (!busy) setDeleting(null);
          }}
        >
          <div className="delete-dialog">
            <h2>Delete transaction?</h2>
            <p>
              {deleting.description} · {dateText(deleting.date)} ·{" "}
              {money(deleting.cents)}
            </p>
            <div className="dialog-actions">
              <button
                className="button"
                disabled={busy}
                onClick={() => setDeleting(null)}
              >
                Cancel
              </button>
              <button
                className="button delete-button"
                disabled={busy}
                onClick={remove}
              >
                {busy ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
