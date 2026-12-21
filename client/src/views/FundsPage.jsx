'use client';

import React, { useState } from 'react';
import { Plus, Wallet, X } from 'lucide-react';
import { useLedger } from '../layouts/LedgerLayout.jsx';
import { CashFlow, Metric } from '../components/Insights.jsx';
import { DateStepper, entryDate, PageHeading } from '../components/PageControls.jsx';
import { EmptyState, TransactionTable } from '../components/TransactionTable.jsx';
import { useAuth } from '../services/auth.jsx';
import { money, periodLabel, summarize } from '../utils/ledger.js';

function FundDialog({ onClose, onCreated }) {
  const { guest, request: api } = useAuth();
  const { funds } = useLedger();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (saving || !name.trim()) return;
    if (guest && funds.some((fund) => fund.name.toLowerCase() === name.trim().toLowerCase())) {
      setError("A fund with this name already exists.");
      return;
    }
    setSaving(true);
    setError('');
    try {
      onCreated(await api('/funds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      }));
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  }

  return <dialog aria-labelledby="fund-dialog-title" ref={(node) => { if (node && !node.open) node.showModal(); }}
    onCancel={(event) => { event.preventDefault(); if (!saving) onClose(); }}>
    <form onSubmit={submit}>
      <div className="dialog-heading"><h2 id="fund-dialog-title">Create a fund</h2>
        <button className="icon-button" type="button" aria-label="Close" disabled={saving} onClick={onClose}><X size={20} /></button></div>
      <div className="form-grid"><label className="full">Fund name
        <input autoFocus maxLength={60} placeholder="e.g. Emergency savings" value={name} onChange={(event) => setName(event.target.value)} required />
      </label></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dialog-actions"><button className="button" type="button" disabled={saving} onClick={onClose}>Cancel</button>
        <button className="button primary" disabled={saving || !name.trim()}>{saving ? 'Creating…' : 'Create fund'}</button></div>
    </form>
  </dialog>;
}

export function FundsPage() {
  const { funds, fundEntries, date, setDate, createFund, addTransaction, listProps, loading = false } = useLedger();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const activeFund = funds.find((fund) => fund.id === selectedId) || funds[0];
  const activeEntries = fundEntries.filter((entry) => entry.fundId === activeFund?.id);
  const monthEntries = activeEntries.filter((entry) => entry.date.startsWith(date.slice(0, 7)));
  const overall = summarize(fundEntries);
  const add = () => addTransaction(entryDate(date), activeFund.id);

  return <>
    <PageHeading title="Funds" subtitle="Set money aside and track activity for each fund.">
      {!loading && <button className="button primary" onClick={() => setShowCreate(true)}><Plus size={18} />New fund</button>}
    </PageHeading>
    <div className="metrics-grid fund-metrics">
      <Metric label="Total fund balance" cents={overall.income - overall.expense} type="balance" description="Across all funds" loading={loading} />
      <Metric label="Total money in" cents={overall.income} type="income" description="Across all funds" loading={loading} />
      <Metric label="Total money out" cents={overall.expense} type="expense" description="Across all funds" loading={loading} />
    </div>
    {!loading && !activeFund && <section className="panel"><EmptyState icon={Wallet} title="Create your first fund"
      description="Give a savings goal or a separate pool of money a name, then record its income and expenses here."
      action="New fund" onAction={() => setShowCreate(true)} /></section>}
    {activeFund && <>
      <div className="fund-list" aria-label="Select a fund">
        {funds.map((fund) => {
          const totals = summarize(fundEntries.filter((entry) => entry.fundId === fund.id));
          return <button key={fund.id} className="panel fund-card" aria-pressed={fund.id === activeFund.id} onClick={() => setSelectedId(fund.id)}>
            <span className="metric-icon balance"><Wallet size={19} /></span>
            <span><strong>{fund.name}</strong><small>Current balance</small></span>
            <b>{money(totals.income - totals.expense)}</b>
          </button>;
        })}
      </div>
      <CashFlow lineChart entries={activeEntries} date={date} onMonth={setDate} title={activeFund.name + ' cash flow'} />
      <TransactionTable key={activeFund.id + date.slice(0, 7)} entries={monthEntries} title={activeFund.name + ' activity'}
        subtitle={periodLabel(date, 'Monthly')} actions={<div className="heading-actions"><DateStepper date={date} onChange={setDate} />
          <button className="button primary" onClick={add}><Plus size={17} />Add activity</button></div>} onAdd={add} {...listProps} />
    </>}
    {showCreate && <FundDialog onClose={() => setShowCreate(false)} onCreated={(fund) => {
      createFund(fund);
      setSelectedId(fund.id);
      setShowCreate(false);
    }} />}
  </>;
}
