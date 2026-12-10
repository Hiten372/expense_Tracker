import React, { useEffect } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Download, Plus, Printer } from 'lucide-react';
import { exportCsv, periodLabel, shiftDate } from '../utils/ledger.js';

export function PageHeading({ title, onAdd }) {
  useEffect(() => {
    document.title = title + ' | Ledger';
  }, [title]);
  return <header className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-7">
    <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">{title}</h1>
    {onAdd && <button className="button primary min-h-11 print:hidden" onClick={onAdd}><Plus size={18} />Add transaction</button>}
  </header>;
}

export function ReportToolbar({ children, entries, fileLabel, printLabel }) {
  return <>
    <p className="mb-3 hidden text-sm print:block">{printLabel}</p>
    <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs sm:gap-3 sm:p-3 print:hidden">
      {children}
      <div className="flex flex-wrap gap-2 sm:ml-auto">
        <button className="button" disabled={!entries.length} onClick={() => exportCsv(entries, fileLabel)}><Download size={15} />CSV</button>
        <button className="button" onClick={() => window.print()}><Printer size={15} />Print / PDF</button>
      </div>
    </div>
  </>;
}

export function SegmentedControl({ label, options, value, onChange }) {
  return <div className="segmented" role="group" aria-label={label}>
    {options.map((option) => <button key={option} aria-pressed={value === option} onClick={() => onChange(option)}>{option}</button>)}
  </div>;
}

export function DateStepper({ date, range, onChange }) {
  return <div className="date-step">
    <button className="icon-button" aria-label="Previous period" onClick={() => onChange(shiftDate(date, range, -1))}><ChevronLeft size={18} /></button>
    <label><CalendarDays size={16} /><span>{periodLabel(date, range)}</span>
      <input aria-label="Jump to date" type="date" min="2000-01-01" max="2099-12-31" value={date}
        onChange={(event) => { if (event.target.validity.valid && event.target.value) onChange(event.target.value); }} />
    </label>
    <button className="icon-button" aria-label="Next period" onClick={() => onChange(shiftDate(date, range, 1))}><ChevronRight size={18} /></button>
  </div>;
}
