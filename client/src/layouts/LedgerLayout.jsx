'use client';

import ThemeToggle from '../components/ThemeToggle.jsx';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Check, ChevronRight, LayoutGrid, LogOut, ReceiptText, Search, ShieldCheck, Wallet, X } from 'lucide-react';
import { TransactionDialog } from '../components/TransactionDialog.jsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../services/auth.jsx';
import { demoMode as hostedDemo } from '../services/api.js';
import { dateText, money, today } from '../utils/ledger.js';

const LedgerContext = createContext(null);

export function useLedger() {
  return useContext(LedgerContext);
}

const links = [
  { to: '/', label: 'Overview', icon: LayoutGrid },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/funds', label: 'Funds', icon: Wallet },
];

export function LedgerLayout({ children, user, ledger, initialDate }) {
  const { logout, guest, request: api } = useAuth();
  const demoMode = guest || hostedDemo;
  const base = guest ? "/demo" : "";
  const pathname = usePathname().slice(base.length) || "/";
  const [demoHidden, setDemoHidden] = useState({});
  const previousPath = useRef(pathname);
  const [date, setDate] = useState(initialDate);
  const [entries, setEntries] = useState(ledger.entries);
  const [funds, setFunds] = useState(ledger.funds);
  const [editing, setEditing] = useState(null);
  const [failedAdds, setFailedAdds] = useState([]);
  const nextId = useRef(0);
  const dialog = editing || failedAdds[0];
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [notice, setNotice] = useState(null);
  const activePage = pathname === '/search' ? 'Transactions' : links.find(({ to }) => to === pathname)?.label;
  const displayName = demoMode ? 'Demo workspace' : user.email;
  const initials = demoMode ? 'LW' : user.email.slice(0, 2).toUpperCase();

  useEffect(() => {
    if (demoMode || previousPath.current === pathname) return;
    previousPath.current = pathname;
    const controller = new AbortController();
    const { signal } = controller;
    api('/auth/me', { signal, cache: 'no-store' }).then(({ user: current }) => {
      if (!signal.aborted && current.id !== user.id) window.location.reload();
    }).catch((error) => {
      if (signal.aborted) return;
      if (error.status === 401) window.dispatchEvent(new Event('ledger:session-expired'));
      else setNotice({ error: true, text: 'Could not verify your session. Please refresh.' });
    });
    return () => controller.abort();
  }, [pathname, user.id]);

  useEffect(() => {
    if (!notice || notice.error) return;
    const timeout = setTimeout(() => setNotice(null), 5500);
    return () => clearTimeout(timeout);
  }, [notice]);

  function closeDialog() {
    if (editing) setEditing(null);
    else setFailedAdds((queue) => queue.slice(1));
  }
  async function createTransaction(draft) {
    const id = 'pending-' + nextId.current++;
    const key = dialog.key || Array.from(crypto.getRandomValues(new Uint8Array(16)),
      byte => byte.toString(16).padStart(2, '0')).join('');
    const pending = { ...draft, id, pending: true, description: draft.description.trim() || draft.category };
    setEntries((items) => [...items, pending]);
    setDate(draft.date);
    setNotice(null);
    closeDialog();
    try {
      const item = await api('/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
        body: JSON.stringify(draft),
        keepalive: true,
      });
      if (!item?.id) throw new Error('Save unconfirmed. Check the ledger before retrying.');
      setEntries((items) => items.map((entry) => entry.id === id ? item : entry));
      setNotice({ text: 'Transaction added.' });
    } catch (error) {
      setEntries((items) => items.filter((entry) => entry.id !== id));
      setFailedAdds((queue) => [...queue, { id, draft, key, error: error.status === 409
        ? 'This request was already saved with different details. Refresh to review it.' : error.message }]);
    }
  }
  function saved(item) {
    setEntries((items) => [...items.filter((entry) => entry.id !== item.id), item]);
    setDate(item.date);
    setNotice({ text: 'Transaction updated.' });
    setEditing(null);
  }
  async function remove() {
    setBusy(true);
    try {
      await api('/transactions/' + encodeURIComponent(deleting.id), { method: 'DELETE' });
      setEntries((items) => items.filter((item) => item.id !== deleting.id));
      setDeleting(null);
      setNotice({ text: 'Transaction deleted.' });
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
    setFunds((items) => [...items, fund].sort((a, b) => a.name.localeCompare(b.name)));
    setNotice({ text: 'Fund created.' });
  }

  const addTransaction = (defaultDate = today(), fundId = '') => setEditing({ defaultDate, fundId });
  const journalEntries = useMemo(() => entries.filter((item) => !item.fundId), [entries]);
  const fundEntries = useMemo(() => entries.filter((item) => Boolean(item.fundId)), [entries]);
  const context = useMemo(() => ({
    base, guest, date, setDate, funds, createFund, addTransaction, journalEntries, fundEntries,
    listProps: {
      onEdit: (item) => setEditing({ item, defaultDate: item.date, fundId: item.fundId || '' }),
      onDelete: setDeleting,
    },
  }), [base, guest, date, funds, journalEntries, fundEntries]);

  return <div className="app-shell">
    <a className="skip-link" href="#ledger-main">Skip to content</a>
    <aside className="sidebar">
      <Link href={base || "/"} prefetch className="brand"><span className="brand-icon"><Wallet size={21} /></span><span>Ledger</span></Link>
      <div className="sidebar-label">Workspace</div>
      <nav className="main-nav" aria-label="Main navigation">
        {links.map(({ to, label, icon: Icon }, index) => <React.Fragment key={to}>
          {index === 2 && <div id="mobile-add-slot" />}
          <Link href={base && to === "/" ? base : base + to} prefetch
          aria-current={activePage === label ? 'page' : undefined}
          className={'nav-link' + (activePage === label ? ' current' : '')}>
          <Icon size={19} aria-hidden="true" /><span>{label}</span>
          </Link>
        </React.Fragment>)}
      </nav>
      <div className="sidebar-bottom">
        {demoMode && <div className="demo-note"><ShieldCheck size={18} /><div><strong>Private demo</strong><p>{guest ? "Sample data resets on refresh or exit." : "Uses fictional transactions"}</p></div></div>}
        <div className="profile">
          <span className="avatar" aria-hidden="true">{initials}</span>
          <div className="profile-text"><strong title={displayName}>{displayName}</strong><span>Personal ledger</span></div>
          {!demoMode && <button className="icon-button sign-out" aria-label="Sign out" title="Sign out" disabled={signingOut} onClick={signOut}><LogOut size={18} /></button>}
        </div>
      </div>
    </aside>

    <div className="app-main">
      <header className="topbar">
        <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={15} /><strong>{activePage}</strong></div>
        <div className="top-actions">
          <ThemeToggle />
          {guest && <a href="/login" className="text-button exit-demo">Exit demo</a>}
          {demoMode && <span className="demo-badge"><span /> Demo mode</span>}
          <Link className="icon-button search-link" aria-label="Search transactions" title="Search transactions" href={base + "/transactions?search=1"} prefetch><Search size={19} /></Link>
          {!demoMode && <button className="icon-button mobile-signout" aria-label="Sign out" disabled={signingOut} onClick={signOut}><LogOut size={19} /></button>}
        </div>
      </header>
      <main className="workspace" id="ledger-main" tabIndex={-1}>
        <LedgerContext.Provider value={context}>{children}</LedgerContext.Provider>
      </main>
    </div>

    {notice && <div className={'toast' + (notice.error ? ' error-toast' : '')} role={notice.error ? 'alert' : 'status'}>
      {!notice.error && <Check size={19} />}{notice.text}
      <button className="icon-button" aria-label="Dismiss message" onClick={() => setNotice(null)}><X size={17} /></button>
    </div>}
    {dialog && !deleting && <TransactionDialog demoHidden={demoHidden} setDemoHidden={setDemoHidden} key={dialog.id || 'editor'} userId={user.id} transaction={dialog.item}
      draft={dialog.draft} initialError={dialog.error} defaultDate={dialog.defaultDate} entries={entries} funds={funds}
      defaultFundId={dialog.fundId} onClose={closeDialog} onCreate={createTransaction} onSaved={saved} />}
    {deleting && <dialog aria-labelledby="delete-title" ref={(node) => { if (node && !node.open) node.showModal(); }}
      onCancel={(event) => { event.preventDefault(); if (!busy) setDeleting(null); }}>
      <div className="delete-dialog">
        <h2 id="delete-title">Delete transaction?</h2>
        <p>{deleting.description} · {dateText(deleting.date)} · {money(deleting.cents)}</p>
        <div className="dialog-actions">
          <button className="button" autoFocus disabled={busy} onClick={() => setDeleting(null)}>Cancel</button>
          <button className="button danger-button" disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete transaction'}</button>
        </div>
      </div>
    </dialog>}
  </div>;
}
