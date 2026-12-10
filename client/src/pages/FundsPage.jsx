import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { Funds } from '../components/Funds.jsx';
import { PageHeading } from '../components/PageControls.jsx';
import { today } from '../utils/ledger.js';

export function FundsPage() {
  const { funds, fundEntries, date, setDate, createFund, addTransaction, listProps, loading } = useOutletContext();
  return <>
    <PageHeading title="Your funds" />
    {loading ? <p role="status" className="panel p-6 text-sm text-slate-600">Loading funds…</p> : <Funds funds={funds} entries={fundEntries}
      date={date} onDateChange={setDate} onCreate={createFund} onAdd={(fundId) => addTransaction(today().startsWith(date.slice(0, 7)) ? today() : date, fundId)} {...listProps} />}
  </>;
}
