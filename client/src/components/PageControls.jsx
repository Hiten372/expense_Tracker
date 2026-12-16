import React from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, Download, Plus, Printer } from 'lucide-react';
import { exportCsv, periodLabel, shiftDate, today } from '../utils/ledger.js';

export function PageHeading({ title, subtitle, onAdd, children }) {
  const [slot, setSlot] = React.useState(null);
  React.useEffect(() => {
    const mobile = window.matchMedia('(max-width: 850px)');
    const sync = () => setSlot(mobile.matches ? document.getElementById('mobile-add-slot') : null);
    sync();
    mobile.addEventListener('change', sync);
    return () => mobile.removeEventListener('change', sync);
  }, []);

  return <header className="page-heading">
    <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    <div className="heading-actions">{children}
      {onAdd && (slot ? createPortal(
        <button className="button primary" aria-label="Add transaction" onClick={onAdd}><Plus size={24} /></button>,
        slot
      ) : <button className="button primary" onClick={onAdd}><Plus size={19} />Add transaction</button>)}
    </div>
  </header>;
}

export function ReportToolbar({ children, entries, fileLabel, printLabel }) {
  return <>
    <p className="print-period">{printLabel}</p>
    <div className="report-toolbar">
      {children}
      <div className="report-actions">
        <button className="button" disabled={!entries.length} onClick={() => exportCsv(entries, fileLabel)}><Download size={16} /> Export CSV</button>
        <button className="button" onClick={() => window.print()}><Printer size={16} /> Print / PDF</button>
      </div>
    </div>
  </>;
}

export function SegmentedControl({ label, options, value, onChange }) {
  return <div className="segmented" role="group" aria-label={label}>
    {options.map((option) => <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(option)}>{option}</button>)}
  </div>;
}

export function DateStepper({ date, range = 'Monthly', onChange }) {
  const type = range === 'Monthly' ? 'month' : 'date';
  const value = range === 'Monthly' ? date.slice(0, 7) : date;
  return <div className="date-step">
    <button className="icon-button" aria-label="Previous period" disabled={shiftDate(date, range, -1) === date}
      onClick={() => onChange(shiftDate(date, range, -1))}><ChevronLeft size={17} /></button>
    <label><CalendarDays size={16} aria-hidden="true" /><span>{periodLabel(date, range)}</span>
      <input aria-label="Jump to date" type={type} min={type === 'month' ? '2000-01' : '2000-01-01'}
        max={type === 'month' ? '2099-12' : '2099-12-31'} value={value}
        onClick={(event) => { try { event.currentTarget.showPicker?.(); } catch { /* Native input remains available. */ } }}
        onChange={(event) => {
          if (event.target.validity.valid && event.target.value) onChange(type === 'month' ? event.target.value + '-01' : event.target.value);
        }} />
    </label>
    <button className="icon-button" aria-label="Next period" disabled={shiftDate(date, range, 1) === date}
      onClick={() => onChange(shiftDate(date, range, 1))}><ChevronRight size={17} /></button>
  </div>;
}

export function entryDate(date, range = 'Monthly') {
  const now = today();
  const length = range === 'Yearly' ? 4 : 7;
  return range !== 'Daily' && now.slice(0, length) === date.slice(0, length) ? now : date;
}
