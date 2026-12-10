import React from 'react';
import { Search, X } from 'lucide-react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { EntryList } from '../components/Journal.jsx';
import { PageHeading, ReportToolbar } from '../components/PageControls.jsx';

export function SearchPage() {
  const { journalEntries, loading, addTransaction, listProps } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const term = query.trim().toLowerCase();
  const results = journalEntries.filter((item) => [item.date, item.description, item.category, item.type]
    .some((value) => value?.toLowerCase().includes(term)));
  const updateQuery = (value) => setParams(value ? { q: value } : {}, { replace: true });

  return <>
    <PageHeading title="Find transactions" onAdd={() => addTransaction()} />
    <ReportToolbar entries={results} fileLabel="all" printLabel={term ? 'Search: ' + query : 'All transactions'}>
      <div role="search" className="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-slate-600 focus-within:border-teal-700 sm:max-w-sm">
        <Search size={17} aria-hidden="true" />
        <input className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-900 focus:outline-none" aria-label="Search transactions"
          placeholder="Name, category or date" value={query} onChange={(event) => updateQuery(event.target.value)} />
        {query && <button className="icon-button" aria-label="Clear search" onClick={() => updateQuery('')}><X size={16} /></button>}
      </div>
    </ReportToolbar>
    <EntryList entries={results} title={term ? 'Search results' : 'All transactions'} loading={loading}
      emptyTitle={term ? 'No matching transactions' : undefined} {...listProps} />
  </>;
}
