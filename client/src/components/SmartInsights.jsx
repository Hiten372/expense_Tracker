import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CalendarDays, ChartNoAxesCombined, CircleAlert, PiggyBank, Repeat2,
  ShieldAlert, Sparkles, Trophy } from 'lucide-react';
import { loadInsights } from '../services/insights.js';
import { money, periodLabel } from '../utils/ledger.js';
import { TransactionTable } from './TransactionTable.jsx';

const icons = {
  unusual: ShieldAlert, suggestion: PiggyBank, forecast: ChartNoAxesCombined,
  recurring: Repeat2, streak: Trophy, weekend: CalendarDays, savings: PiggyBank,
};
const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
function range(start, end) {
  if (start.slice(0, 4) !== end.slice(0, 4)) return start + ' ? ' + end;
  const first = shortDate.format(new Date(start));
  return start === end ? first : first + ' – ' + shortDate.format(new Date(end));
}

function InsightCard({ item, active, select }) {
  const Icon = icons[item.type] || (item.severity === 'positive' ? Trophy :
    item.severity === 'critical' ? CircleAlert : ChartNoAxesCombined);
  const { from, through, previous, previousEnd } = item.period;
  return <button className={'insight-card ' + item.severity} aria-expanded={active} onClick={select}>
    <span className="insight-title"><Icon size={18} aria-hidden="true" />{item.title}<ArrowUpRight size={16} /></span>
    <strong>{item.highlight}</strong>
    <span>{item.description}</span>
    <small>{range(from, through)}{previous && ' vs ' + range(previous, previousEnd)}</small>
  </button>;
}

function Related({ item, entries, listProps, close }) {
  const panel = useRef(null);
  useEffect(() => { panel.current.focus(); }, [item.id]);
  const { from, through, previous, previousEnd, category, type, purchase } = item.action;
  const related = entries.filter((r) => !r.pending && (type === 'net' ? r.type !== 'transfer' : r.type === type)
    && (!purchase || (r.cents === purchase.cents && r.description?.trim().toLowerCase() === purchase.description))
    && (!category || r.category === category) && ((r.date >= from && r.date <= through) ||
      (previous && r.date >= previous && r.date <= previousEnd)));
  return <div ref={panel} tabIndex={-1} className="insight-detail">
    {related.length ? <TransactionTable key={item.id} title={category || item.title} entries={related}
      subtitle="Related journal transactions" actions={<button className="button" onClick={close}>Close</button>} {...listProps} />
      : <p>No matching expenses recorded. <button className="text-button" onClick={close}>Close</button></p>}
  </div>;
}

export function SmartInsights({ month, ...props }) {
  const [range, setRange] = useState('Monthly');
  const period = range === 'All time' ? 'all' : range === 'Yearly' ? month.slice(0, 4) : month;
  return <InsightResults key={period} period={period} range={range} setRange={setRange} {...props} />;
}

function InsightResults({ guest, period, entries, listProps, range, setRange }) {
  const label = period === 'all' ? 'All time' : period.length === 4 ? period : periodLabel(period + '-01', 'Monthly');
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState(null);
  const refresh = () => setRevision((value) => value + 1);
  useEffect(() => {
    if (entries.some((r) => r.pending)) return;
    const controller = new AbortController();
    const { signal } = controller;
    loadInsights(period, entries, signal, guest)
      .then((data) => {
        if (!signal.aborted) setResult({ ...data, entries, revision });
      })
      .catch(() => { if (!signal.aborted) setResult({ error: true, entries, revision }); });
    return () => controller.abort();
  }, [period, entries, revision, guest]);

  const loading = result?.entries !== entries || result?.revision !== revision;
  const items = result?.insights || [];
  const visible = expanded ? items : items.slice(0, 3);
  const active = visible.find((item) => item.id === selected);
  return <section className="panel smart" aria-labelledby="smart-title">
    <div className="panel-heading">
      <div><h2 id="smart-title"><Sparkles size={19} /> Smart spending insights</h2>
        <p>{label} · Journal only</p></div>
      <div className="smart-actions">
        <select className="compact-select" aria-label="Insights period" value={range}
          onChange={(event) => setRange(event.target.value)}>
          <option>Monthly</option>
          <option>Yearly</option>
          <option>All time</option>
        </select>
        {items.length > 0 && <button className="text-button" aria-expanded={expanded}
          onClick={() => { setExpanded(!expanded); setSelected(null); }}>
          {expanded ? 'Show highlights' : 'View all insights (' + items.length + ')'}</button>}
      </div>
    </div>
    {loading ? <div className="smart-grid" role="status" aria-label="Loading insights">
      {[1, 2, 3].map((key) => <span className="chart-loading" key={key} />)}
    </div> : result.error ? <p role="alert" className="smart-message">Insights are unavailable right now.{' '}
      <button className="text-button" onClick={refresh}>Try again</button></p>
      : !items.length ? <p className="smart-message">Add more transactions to unlock personalized spending insights.</p>
      : <>
        {expanded && <p className="smart-message">Select a card to review transactions. {period.length === 7 ? 'Current month comparisons use matching days.' : 'Choose Monthly for spending comparisons and habits.'}</p>}
        <div className="smart-grid">{visible.map((item) => <InsightCard key={item.id} item={item}
          active={active === item} select={() => setSelected(active === item ? null : item.id)} />)}</div>
        {active && <Related item={active} entries={entries} listProps={listProps} close={() => setSelected(null)} />}
      </>}
  </section>;
}
