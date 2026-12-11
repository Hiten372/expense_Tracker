'use client';

import React, { useState } from 'react';
import { useLedger } from '../layouts/LedgerLayout.jsx';
import { CashFlow, CategoryBreakdown } from '../components/Insights.jsx';
import { DateStepper, entryDate, PageHeading, ReportToolbar, SegmentedControl } from '../components/PageControls.jsx';
import { TransactionTable } from '../components/TransactionTable.jsx';
import { periodLabel, types } from '../utils/ledger.js';

export function AnalyticsPage() {
  const { date, setDate, journalEntries, addTransaction, listProps, loading = false } = useLedger();
  const [range, setRange] = useState('Monthly');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('');
  const allTime = range === 'All time';
  const month = date.slice(0, 7);
  const entries = allTime ? journalEntries : journalEntries.filter((item) => item.date.startsWith(month));
  const detail = entries.filter((item) => item.type === type && item.category === category);
  const add = () => addTransaction(allTime ? undefined : entryDate(date));

  function jump(next) {
    setDate(next);
    setRange('Monthly');
    setCategory('');
  }
  return <>
    <PageHeading title="Analytics" subtitle="Compare income and expenses and see which categories drive your spending."
      onAdd={loading ? undefined : add} />
    <ReportToolbar entries={category ? detail : entries} fileLabel={allTime ? 'all' : month} printLabel={allTime ? 'All time' : periodLabel(date, 'Monthly')}>
      <SegmentedControl label="Analytics period" options={['Monthly', 'All time']} value={range}
        onChange={(next) => { setRange(next); setCategory(''); }} />
      {!allTime && <DateStepper date={date} onChange={jump} />}
      <select aria-label="Category breakdown type" value={type} onChange={(event) => { setType(event.target.value); setCategory(''); }}>
        {Object.entries(types).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </ReportToolbar>
    <div className="charts-grid">
      <CashFlow entries={journalEntries} date={date} onMonth={jump} acrossYears={allTime} loading={loading} />
      <CategoryBreakdown entries={entries} type={type} category={category} onCategory={setCategory} loading={loading} />
    </div>
    {category && <TransactionTable key={category} entries={detail} title={category} loading={loading} onAdd={add}
      actions={<button className="button" onClick={() => setCategory('')}>All categories</button>} {...listProps} />}
  </>;
}
