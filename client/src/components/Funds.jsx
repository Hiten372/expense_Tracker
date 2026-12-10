import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, Wallet, X } from 'lucide-react';
import { CashChart } from './CashChart.jsx';
import { EntryList } from './Journal.jsx';
import { money, summarize } from '../utils/ledger.js';
import { api } from '../services/api.js';

function FundDialog({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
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

  return <dialog ref={(element) => { if (element && !element.open) element.showModal(); }} onCancel={(event) => { event.preventDefault(); if (!saving) onClose(); }}>
    <form onSubmit={submit}>
      <div className="dialog-heading"><h2>Create a fund</h2>
        <button className="icon-button" type="button" aria-label="Close" disabled={saving} onClick={onClose}><X size={20}/></button></div>
      <div className="form-grid">
        <label className="full">Fund name<input autoFocus maxLength={60} placeholder="e.g. Emergency savings" value={name} onChange={(event) => setName(event.target.value)} required/></label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="dialog-actions"><button className="button" type="button" disabled={saving} onClick={onClose}>Cancel</button>
        <button className="button primary" disabled={saving || !name.trim()}>{saving ? 'Creating…' : 'Create fund'}</button></div>
    </form>
  </dialog>;
}

function Metric({ label, value, Icon, tone }) {
  return <section className="panel stat">
    <div className="stat-heading"><span className={'metric-icon ' + tone}><Icon size={19}/></span><h2>{label}</h2></div>
    <strong>{money(value)}</strong>
  </section>;
}

export function Funds({ funds, entries, date, onDateChange, onCreate, onAdd, onEdit, onDelete, fundName }) {
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const activeFund = funds.find((fund) => fund.id === selectedId) || funds[0];
  const fundEntries = useMemo(() => entries.filter((entry) => activeFund && entry.fundId === activeFund.id), [entries, activeFund]);
  const month = date.slice(0, 7);
  const monthEntries = fundEntries.filter((entry) => entry.date.startsWith(month));
  const monthTotals = summarize(monthEntries);
  const overall = funds.reduce((total, fund) => {
    const sum = summarize(entries.filter((entry) => entry.fundId === fund.id));
    return total + sum.income - sum.expense;
  }, 0);
  const overallIncome = funds.reduce((total, fund) => total + summarize(entries.filter((entry) => entry.fundId === fund.id)).income, 0);
  const overallExpense = funds.reduce((total, fund) => total + summarize(entries.filter((entry) => entry.fundId === fund.id)).expense, 0);
  const yearEntries = fundEntries.filter((entry) => entry.date.startsWith(date.slice(0, 4)));

  return <div className="space-y-6">
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Metric label="Total fund balance" value={overall} Icon={Wallet} tone="purple"/>
      <Metric label="Total money in" value={overallIncome} Icon={ArrowDownLeft} tone="green"/>
      <Metric label="Total money out" value={overallExpense} Icon={ArrowUpRight} tone="orange"/>
    </div>

    {funds.length === 0 ? <section className="panel grid justify-items-center gap-3 px-5 py-12 text-center">
      <span className="metric-icon purple !h-12 !w-12 rounded-2xl"><Wallet size={23}/></span>
      <h2 className="text-lg font-bold">Start with your first fund</h2>
      <p className="max-w-md text-sm leading-6 text-[var(--muted)]">Create a fund for something you want to track. You can then record income and expenses directly against it.</p>
      <button className="button primary mt-1" onClick={() => setShowCreate(true)}><Plus size={17}/>Create your first fund</button>
    </section> : <>
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight">Fund balances</h2>
          <button className="button primary" onClick={() => setShowCreate(true)}><Plus size={17}/>New fund</button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {funds.map((fund) => {
            const totals = summarize(entries.filter((entry) => entry.fundId === fund.id));
            const balance = totals.income - totals.expense;
            const selected = activeFund?.id === fund.id;
            return <button key={fund.id} aria-pressed={selected} onClick={() => setSelectedId(fund.id)}
              className={'rounded-2xl border p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176555] ' +
                (selected ? 'border-[#176555] bg-[#edf6f1] shadow-[0_0_0_2px_#17655518]' : 'border-[var(--line)] bg-white hover:border-[#9acbb8] hover:bg-[#fbfdfc]')}>
              <span className="flex items-start justify-between gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#dff2ea] text-[#176555]"><Wallet size={19}/></span>
                <span className={'rounded-full px-2.5 py-1 text-[11px] font-bold ' + (balance < 0 ? 'bg-[#faeee5] text-[#9a4a2d]' : 'bg-[#e7f4ec] text-[#176044]')}>{balance < 0 ? 'Negative balance' : balance > 0 ? 'Positive balance' : 'Zero balance'}</span>
              </span>
              <span className="mt-4 block truncate text-base font-bold text-[#182d2a]">{fund.name}</span>
              <span className="mt-1 block text-xs text-[var(--muted)]">Current balance</span>
              <strong className="mt-1 block text-xl tracking-tight text-[#182d2a]">{money(balance)}</strong>
              <span className="mt-3 flex gap-4 border-t border-[#dce7e3] pt-3 text-xs">
                <span className="text-[#176044]">In <strong>{money(totals.income)}</strong></span>
                <span className="text-[#9a4a2d]">Out <strong>{money(totals.expense)}</strong></span>
              </span>
            </button>;
          })}
        </div>
      </section>

      <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,1fr)]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-lg font-bold tracking-tight">{activeFund.name} activity</h2><p className="mt-1 text-sm text-[var(--muted)]">Monthly in and out · {month}</p></div>
            <button className="button primary" onClick={() => onAdd(activeFund.id)}><Plus size={17}/>Add activity</button>
          </div>
          <EntryList entries={monthEntries} title={'Activity · ' + month} loading={false} onAdd={() => onAdd(activeFund.id)} onEdit={onEdit} onDelete={onDelete} fundName={fundName}/>
        </div>
        <div className="space-y-4">
          <section className="grid grid-cols-2 gap-3">
            <Metric label="Money in this month" value={monthTotals.income} Icon={ArrowDownLeft} tone="green"/>
            <Metric label="Money out this month" value={monthTotals.expense} Icon={ArrowUpRight} tone="orange"/>
          </section>
          <div className="panel p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div><h3 className="text-base font-bold">Fund cash flow</h3><p className="mt-1 text-xs text-[var(--muted)]">{activeFund.name} · {date.slice(0, 4)}</p></div>
              <label className="sr-only" htmlFor="fund-month">Select month</label>
              <input id="fund-month" className="rounded-lg border border-[var(--line)] bg-white px-2 py-1.5 text-xs font-semibold text-[#182d2a]" type="month" value={month} min="2000-01" max="2099-12" onChange={(event) => event.target.value && onDateChange(event.target.value + '-01')}/>
            </div>
            <CashChart entries={yearEntries} year={date.slice(0, 4)} selectedMonth={date.slice(5, 7)} onMonth={(value) => onDateChange(date.slice(0, 4) + '-' + String(value).padStart(2, '0') + '-01')} onYear={() => {}}/>
          </div>
        </div>
      </section>
    </>}
    {showCreate && <FundDialog onClose={() => setShowCreate(false)} onCreated={(fund) => { onCreate(fund); setSelectedId(fund.id); setShowCreate(false); }}/>}
  </div>;
}
