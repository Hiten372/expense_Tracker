'use client';

import React, { useState } from 'react';
import { SmartInsights } from '../components/SmartInsights.jsx';
import { useLedger } from '../layouts/LedgerLayout.jsx';
import { CashFlow, CategoryBreakdown, SpendingTrend } from '../components/Insights.jsx';
import { DateStepper, entryDate, PageHeading, ReportToolbar, SegmentedControl } from '../components/PageControls.jsx';
import { TransactionTable } from '../components/TransactionTable.jsx';
import { periodLabel, today, types } from '../utils/ledger.js';

export function AnalyticsPage() {
  const { guest, date, setDate, journalEntries, addTransaction, listProps, loading = false } = useLedger();
  const [range, setRange] = useState('Monthly');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('');
  const allTime = range === 'All time';
  const yearly = range === 'Yearly';
  const period = date.slice(0, yearly ? 4 : 7);
  const currentYear = Number(today().slice(0, 4));
  const years = yearly ? [...new Set([
    currentYear, currentYear - 1, currentYear - 2, Number(period),
    ...journalEntries.map((item) => Number(item.date.slice(0, 4))),
  ])].sort((a, b) => b - a) : [];
  const entries = allTime ? journalEntries : journalEntries.filter((item) => item.date.startsWith(period));
  const detail = entries.filter((item) => item.type === type && item.category === category);
  const add = () => addTransaction(allTime ? undefined : entryDate(date, range));

  function jump(next) {
    setDate(next);
    setRange(allTime ? 'Yearly' : 'Monthly');
    setCategory('');
  }
  return <>
    <PageHeading title="Analytics" subtitle="Compare income and expenses and see which categories drive your spending."
      onAdd={loading ? undefined : add} />
    <ReportToolbar entries={category ? detail : entries} fileLabel={allTime ? 'all' : period} printLabel={allTime ? 'All time' : periodLabel(date, range)}>
      <SegmentedControl label="Analytics period" options={['Monthly', 'Yearly', 'All time']} value={range}
        onChange={(next) => { setRange(next); setCategory(''); }} />
      {range === 'Monthly' && <DateStepper date={date} onChange={jump} />}
      {yearly && <select aria-label="Analytics year" value={period} onChange={(event) => {
        setDate(event.target.value + '-01-01');
        setCategory('');
      }}>
        {years.map((year) => <option key={year} value={year}>{year}</option>)}
      </select>}
      <select aria-label="Category breakdown type" value={type} onChange={(event) => { setType(event.target.value); setCategory(''); }}>
        {Object.entries(types).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </ReportToolbar>
    <div className="charts-grid">
      <CashFlow entries={yearly ? entries : journalEntries} date={date} onMonth={jump} acrossYears={allTime} calendarYear={yearly} loading={loading} />
      <CategoryBreakdown entries={entries} type={type} category={category} onCategory={setCategory} loading={loading} />
    </div>
    {type === 'expense' && <SpendingTrend entries={journalEntries} date={date} range={range} category={category} loading={loading} />}
    <SmartInsights guest={guest} key={range + period} period={allTime ? "all" : period} entries={journalEntries} listProps={listProps} />
    {category && <TransactionTable key={category} entries={detail} title={category} loading={loading} onAdd={add}
      actions={<button className="button" onClick={() => setCategory('')}>All categories</button>} {...listProps} />}
  </>;
}
