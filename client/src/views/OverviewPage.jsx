"use client";

import React from "react";
import Link from "next/link";
import { useLedger } from "../layouts/LedgerLayout.jsx";
import { SmartInsights } from "../components/SmartInsights.jsx";
import {
  CashFlow,
  CategoryBreakdown,
  Metric,
  SpendingTrend,
} from "../components/Insights.jsx";
import {
  DateStepper,
  entryDate,
  PageHeading,
} from "../components/PageControls.jsx";
import { TransactionTable } from "../components/TransactionTable.jsx";
import { periodLabel, summarize } from "../utils/ledger.js";

export function OverviewPage() {
  const {
    base,
    guest,
    date,
    setDate,
    journalEntries,
    addTransaction,
    listProps,
    loading = false,
  } = useLedger();
  const month = date.slice(0, 7);
  const period = journalEntries.filter((entry) => entry.date.startsWith(month));
  const before = summarize(
    journalEntries.filter((entry) => entry.date < month),
  );
  const totals = summarize(period);
  const change = totals.income - totals.expense;
  const add = () => addTransaction(entryDate(date));
  const monthLabel = periodLabel(date, "Monthly");

  return (
    <>
      <PageHeading
        title="Overview"
        subtitle="See where your money goes and how much you have left."
        onAdd={loading ? undefined : add}
      >
        <DateStepper date={date} onChange={setDate} />
      </PageHeading>
      <div className="metrics-grid overview-metrics">
        <Metric
          label="Closing balance"
          cents={before.income - before.expense + change}
          type="balance"
          description={"Through " + monthLabel}
          loading={loading}
        />
        <Metric
          label="Income"
          cents={totals.income}
          count={period.filter((entry) => entry.type === "income").length}
          type="income"
          description="Money in this month"
          loading={loading}
        />
        <Metric
          label="Change"
          cents={change}
          type="change"
          description="Income minus expenses"
          loading={loading}
        />
        <Metric
          label="Expenses"
          cents={totals.expense}
          count={period.filter((entry) => entry.type === "expense").length}
          type="expense"
          description="Money out this month"
          loading={loading}
        />
      </div>
      <div className="charts-grid">
        <CashFlow
          entries={journalEntries}
          date={date}
          onMonth={setDate}
          loading={loading}
        />
        <CategoryBreakdown
          base={base}
          entries={period}
          period={month}
          dashboard
          loading={loading}
        />
      </div>
      <SpendingTrend entries={journalEntries} date={date} loading={loading} />
      <SmartInsights
        guest={guest}
        month={month}
        entries={journalEntries}
        listProps={listProps}
      />
      <TransactionTable
        entries={period}
        title="Recent transactions"
        subtitle={"Journal activity for " + monthLabel}
        actions={
          <Link
            className="button"
            prefetch
            href={base + "/transactions?period=" + month}
          >
            View transactions
          </Link>
        }
        preview={5}
        loading={loading}
        onAdd={add}
        {...listProps}
      />
    </>
  );
}
