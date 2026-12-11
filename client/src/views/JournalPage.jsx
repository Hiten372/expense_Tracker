'use client';

import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, BookOpen, Wallet } from 'lucide-react';
import { useLedger } from '../layouts/LedgerLayout.jsx';
import { EntryList, YearSummary } from '../components/Journal.jsx';
import { DateStepper, PageHeading, ReportToolbar, SegmentedControl } from '../components/PageControls.jsx';
import { money, periodLabel, summarize, today } from '../utils/ledger.js';

const lengths = { Daily: 10, Monthly: 7, Yearly: 4 };

export function JournalPage() {
  const { date, setDate, journalEntries, loading = false, addTransaction, listProps } = useLedger();
  const [range, setRange] = useState('Monthly');
  const prefix = date.slice(0, lengths[range]);
  const period = journalEntries.filter((item) => item.date.startsWith(prefix));
  const { income, expense } = summarize(period);
  const earlier = summarize(journalEntries.filter((item) => item.date < prefix));
  const opening = earlier.income - earlier.expense;
  const add = () => addTransaction(range !== 'Daily' && today().startsWith(prefix) ? today() : date);
  const stats = [
    { label: 'Income', value: income, icon: ArrowDownLeft, tone: 'bg-emerald-50 text-emerald-800' },
    { label: 'Expenses', value: expense, icon: ArrowUpRight, tone: 'bg-orange-50 text-orange-800' },
    { label: 'Carry forward', value: opening, icon: BookOpen, tone: 'bg-slate-100 text-slate-700' },
    { label: 'Closing balance', value: opening + income - expense, icon: Wallet, tone: 'bg-white/15 text-white', featured: true },
  ];
  stats.unshift(stats.pop());
  const totalFlow = Math.abs(income) + Math.abs(expense);

  return <>
    <PageHeading title="Expense journal" description="A clear picture of your money, one transaction at a time." onAdd={add} />
    <ReportToolbar entries={period} fileLabel={prefix} printLabel={periodLabel(date, range)}>
      <SegmentedControl label="Journal period" options={Object.keys(lengths)} value={range} onChange={setRange} />
      <DateStepper date={date} range={range} onChange={setDate} />
    </ReportToolbar>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {stats.map(({ label, value, icon: Icon, tone, featured }) => <section key={label}
        className={'summary-card min-w-0 rounded-2xl border p-3 shadow-xs sm:p-5 print:break-inside-avoid ' + (featured ? 'summary-featured border-teal-900 bg-teal-900 text-white print:bg-white print:text-slate-900' : 'border-slate-200 bg-white')}>
        <div className="flex items-center gap-2">
          <span className={'grid size-8 shrink-0 place-items-center rounded-lg sm:size-10 ' + tone}><Icon size={18} /></span>
          <h2 className={'text-xs font-semibold sm:text-sm ' + (featured ? 'text-teal-50 print:text-slate-700' : 'text-slate-600')}>{label}</h2>
        </div>
        <strong className="mt-3 block text-lg tracking-tight tabular-nums wrap-anywhere sm:text-2xl">{loading ? '—' : money(value)}</strong>
      </section>)}
    </div>
    {!loading && <section className="panel flow-overview mt-5 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-bold tracking-tight">Cash flow overview</h2><p className="mt-1 text-xs text-slate-600">Income and expenses in the selected period</p></div><span className="text-sm font-semibold tabular-nums">Net: {money(income - expense)}</span></div>
      <div className="flow-track mt-4" aria-hidden="true">{totalFlow > 0 && <><span style={{width: `${Math.abs(income)/totalFlow*100}%`}}/><span style={{width: `${Math.abs(expense)/totalFlow*100}%`}}/></>}</div>
      <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-600"><span>Income · {money(income)}</span><span>Expenses · {money(expense)}</span></div>
    </section>}
    {range === 'Yearly'
      ? <YearSummary entries={period} opening={opening} year={prefix} onMonth={(month) => { setDate(month + '-01'); setRange('Monthly'); }} />
      : <EntryList entries={period} opening={opening} loading={loading} onAdd={add} {...listProps} />}
  </>;
}
