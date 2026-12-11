'use client';

import React, { useState } from 'react';
import { useLedger } from '../layouts/LedgerLayout.jsx';
import { Breakdown } from '../components/Breakdown.jsx';
import { CashChart } from '../components/CashChart.jsx';
import { EntryList } from '../components/Journal.jsx';
import { DateStepper, PageHeading, ReportToolbar, SegmentedControl } from '../components/PageControls.jsx';
import { periodLabel, today } from '../utils/ledger.js';

export function ChartsPage() {
  const { date, setDate, journalEntries, addTransaction, listProps } = useLedger();
  const [scope, setScope] = useState('Monthly');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('');
  const allTime = scope === 'All time';
  const month = date.slice(0, 7);
  const year = date.slice(0, 4);
  const chartEntries = allTime ? journalEntries : journalEntries.filter((item) => item.date.startsWith(month));
  const categoryEntries = chartEntries.filter((item) => item.type === type && item.category === category);

  function selectDate(next) {
    setDate(next);
    setScope('Monthly');
    setCategory('');
  }

  return <>
    <PageHeading title="Charts" description="Understand where your money comes from and where it goes." onAdd={() => addTransaction(allTime || today().startsWith(month) ? today() : date)} />
    <ReportToolbar entries={category ? categoryEntries : chartEntries} fileLabel={allTime ? 'all' : month}
      printLabel={allTime ? 'All time' : periodLabel(date, 'Monthly')}>
      <SegmentedControl label="Chart period" options={['Monthly', 'All time']} value={scope} onChange={(next) => { setScope(next); setCategory(''); }} />
      {!allTime && <DateStepper date={date} range="Monthly" onChange={selectDate} />}
    </ReportToolbar>
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(290px,1fr)_minmax(0,1.45fr)]">
      <Breakdown entries={chartEntries} type={type} category={category} onType={(next) => { setType(next); setCategory(''); }} onCategory={setCategory} />
      <CashChart entries={allTime ? journalEntries : journalEntries.filter((item) => item.date.startsWith(year))}
        year={allTime ? null : year} selectedMonth={date.slice(5, 7)}
        onMonth={(index) => selectDate(year + '-' + String(index).padStart(2, '0') + '-01')}
        onYear={(next) => selectDate(next + '-01-01')} />
    </div>
    {category && <EntryList entries={categoryEntries} title={category} onBack={() => setCategory('')} {...listProps} />}
  </>;
}
