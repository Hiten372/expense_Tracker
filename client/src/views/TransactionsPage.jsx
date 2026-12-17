'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLedger } from '../layouts/LedgerLayout.jsx';
import { Metric } from '../components/Insights.jsx';
import { DateStepper, entryDate, PageHeading, ReportToolbar, SegmentedControl } from '../components/PageControls.jsx';
import { TransactionTable, YearSummary } from '../components/TransactionTable.jsx';
import { months, periodLabel, summarize, types } from '../utils/ledger.js';

const lengths = { Daily: 10, Monthly: 7, Yearly: 4, 'All time': 0 };
const datePattern = /^20\d{2}-(0[1-9]|1[0-2])$/;

function dailyBalances(entries, opening) {
  const days = new Map();
  for (const entry of entries) {
    const adjustment = entry.type === 'income' ? entry.cents : entry.type === 'expense' ? -entry.cents : 0;
    days.set(entry.date, (days.get(entry.date) || 0) + adjustment);
  }
  for (const day of [...days.keys()].sort()) {
    opening += days.get(day);
    days.set(day, opening);
  }
  return days;
}

export function TransactionsPage({ searchByDefault = false }) {
  const { date: selectedDate, setDate, journalEntries, addTransaction, listProps } = useLedger();
  const params = useSearchParams();
  const periodParam = params.get('period');
  const periodMonth = datePattern.test(periodParam ?? '') ? periodParam : null;
  const focusSearch = params.get('search') === '1';
  const [selectedRange, setRange] = useState(searchByDefault ? 'All time' : 'Monthly');
  const range = focusSearch ? 'All time' : periodMonth ? 'Monthly' : selectedRange;
  const date = periodMonth && !selectedDate.startsWith(periodMonth) ? periodMonth + '-01' : selectedDate;
  const searchInput = useRef(null);
  const query = params.get('q') || '';
  const category = params.get('category') || '';
  const type = params.get('type') || '';
  const term = query.trim().toLowerCase();
  const filtered = Boolean(term || category || type);
  const prefix = date.slice(0, lengths[range]);
  const period = journalEntries.filter((item) => item.date.startsWith(prefix));
  const results = period.filter((item) => (!category || item.category === category)
    && (!type || item.type === type)
    && (!term || [item.date, item.description, item.category, item.type].some((value) => value?.toLowerCase().includes(term))));
  const categories = [...new Set([...journalEntries.map((item) => item.category), ...(category ? [category] : [])])]
    .sort((a, b) => a.localeCompare(b));
  const totals = summarize(period);
  const prior = summarize(journalEntries.filter((item) => item.date < prefix));
  const opening = prior.income - prior.expense;
  const add = () => addTransaction(range === 'All time' ? undefined : entryDate(date, range));

  useEffect(() => {
    if (!periodMonth && !focusSearch) return;

    const url = new URL(window.location.href);
    if (periodMonth) {
      setDate((current) => current.startsWith(periodMonth) ? current : periodMonth + '-01');
      url.searchParams.delete('period');
    }
    if (focusSearch) {
      searchInput.current?.focus();
      url.searchParams.delete('search');
    }
    setRange(focusSearch ? 'All time' : 'Monthly');
    window.history.replaceState(null, '', url);
  }, [periodMonth, focusSearch, setDate]);

  function update(name, value) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
    window.history.replaceState(null, '', url);
  }
  function clear() {
    window.history.replaceState(null, '', window.location.pathname);
  }

  return <>
    <PageHeading title="Transactions" subtitle="Review, search, and manage your journal entries." onAdd={add} />
    <ReportToolbar entries={results} fileLabel={prefix || 'all'} printLabel={prefix ? periodLabel(date, range) : 'All time'}>
      <SegmentedControl label="Journal period" options={Object.keys(lengths)} value={range} onChange={setRange} />
      {prefix && <DateStepper date={date} range={range} onChange={setDate} />}
    </ReportToolbar>
    <div className="metrics-grid overview-metrics">
      <Metric label="Closing balance" cents={opening + totals.income - totals.expense} type="balance" description="Balance at period end" />
      <Metric label="Income" cents={totals.income} count={period.filter((entry) => entry.type === "income").length} type="income" description="Money in this period" />
      <Metric label="Expenses" cents={totals.expense} count={period.filter((entry) => entry.type === "expense").length} type="expense" description="Money out this period" />
      <Metric label="Carry forward" cents={opening} type="opening" description="Balance at period start" />
    </div>
    <div className="panel filter-bar">
      <div className="search-field" role="search"><Search size={18} aria-hidden="true" />
        <input ref={searchInput} aria-label="Search transactions" placeholder="Search description, category, or date" value={query}
          onChange={(event) => update('q', event.target.value)} />
        {query && <button className="icon-button" aria-label="Clear search" onClick={() => update('q', '')}><X size={16} /></button>}
      </div>
      <div className="filter-fields">
        <SlidersHorizontal size={17} aria-hidden="true" />
        <select aria-label="Filter by type" value={type} onChange={(event) => update('type', event.target.value)}>
          <option value="">All types</option>{Object.entries(types).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
        <select aria-label="Filter by category" value={category} onChange={(event) => update('category', event.target.value)}>
          <option value="">All categories</option>{categories.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        {filtered && <button className="text-button" onClick={clear}>Clear filters</button>}
      </div>
    </div>
    {range === 'Yearly' && !filtered
      ? <YearSummary entries={period} opening={opening} year={prefix} months={months}
        onMonth={(month) => { setDate(month + '-01'); setRange('Monthly'); }} />
      : <TransactionTable key={prefix + '|' + type + '|' + category + '|' + query} entries={results}
        subtitle={new Intl.NumberFormat('en-IN').format(results.length) + (results.length === 1 ? ' transaction' : ' transactions')}
        balances={dailyBalances(period, opening)} onClear={filtered ? clear : undefined} onAdd={add} {...listProps} />}
  </>;
}
