import React, { useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../services/auth.jsx';
import { categoryNames, types } from '../utils/ledger.js';

export function TransactionDialog({ demoHidden, setDemoHidden, userId, transaction, draft, initialError = '', defaultDate, entries, funds = [], defaultFundId, onClose, onCreate, onSaved }) {
  const { guest, request: api } = useAuth();
  const storageKey = 'ledger.hiddenCategories.' + userId;
  const [hidden, setHidden] = useState(() => {
    if (guest) return demoHidden;
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || {};
    } catch {
      return {};
    }
  });
  const [fields, setFields] = useState(transaction ? { ...transaction, amount: String(transaction.cents / 100) } : draft || {
    date: defaultDate, fundId: defaultFundId || '',
    type: 'expense', category: '', amount: '', description: '',
  });
  const [creatingCategory, setCreatingCategory] = useState(false);
  const submitted = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(initialError);
  const fundId = fields.fundId || '';
  const categoryKey = fundId ? `fund:${fundId}:${fields.type}` : fields.type;
  const removed = hidden[categoryKey] || [];
  const matchesScope = (item) => item?.type === fields.type && (item.fundId || '') === fundId;
  const savedCategories = useMemo(() => [...new Set(entries
    .filter(item => item.type === fields.type && (item.fundId || '') === fundId)
    .map(item => item.category))], [entries, fields.type, fundId]);
  const categories = [...new Set([
    ...(fundId ? [] : categoryNames[fields.type]),
    ...savedCategories,
    ...(matchesScope(draft) ? [draft.category] : []),
    ...(matchesScope(transaction) ? [transaction.category] : []),
    ...removed,
  ])];
  function toggleCategory(name) {
    const restoring = removed.includes(name);
    const next = { ...hidden, [categoryKey]: restoring
      ? removed.filter((item) => item !== name)
      : [...removed, name] };
    try {
      if (guest) setDemoHidden(next);
      else localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      setError('Unable to save category preferences in this browser.');
      return;
    }
    setHidden(next);
    if (!restoring && !creatingCategory && fields.category === name) {
      setFields({ ...fields, category: '' });
    }
    setError('');
  }
  function change(event) {
    const { name, value } = event.target;
    if (name === 'fundId') {
      setCreatingCategory(false);
      setFields({ ...fields, fundId: value, category: '' });
      return;
    }
    setFields({ ...fields, [name]: value });
  }
  function selectType(type) {
    if (type === fields.type) return;
    setCreatingCategory(false);
    setFields({ ...fields, type, category: '' });
  }
  function selectCategory(event) {
    const value = event.target.value;
    setCreatingCategory(value === 'new');
    setFields({ ...fields, category: value.startsWith('saved:') ? value.slice(6) : '' });
  }
  async function submit(event) {
    event.preventDefault();
    if (submitted.current) return;
    const cents = Math.round(Number(fields.amount) * 100);
    if (!Number.isSafeInteger(cents) || cents === 0 || Math.abs(cents) > 100000000000) {
      setError('Enter a nonzero amount up to ₹100 crore.');
      return;
    }
    const name = fields.category.trim();
    if (!name) {
      setError('Enter a category name.');
      return;
    }
    const category = categories.find((item) => item.toLowerCase() === name.toLowerCase()) || name;
    submitted.current = true;
    setSaving(true);
    setError('');
    const values = { ...fields, category, cents };
    if (!transaction) {
      onCreate(values);
      return;
    }
    try {
      const result = await api('/transactions/' + encodeURIComponent(transaction.id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (result?.id !== transaction.id) throw new Error('Update unconfirmed. Please retry.');
      onSaved(result);
    } catch (failure) {
      setError(failure.message);
      submitted.current = false;
      setSaving(false);
    }
  }
  return <dialog aria-labelledby="transaction-dialog-title" ref={(element) => { if (element && !element.open) element.showModal(); }} onCancel={(event) => { event.preventDefault(); if (!saving) onClose(); }}>
    <form onSubmit={submit}>
      <div className="dialog-heading"><h2 id="transaction-dialog-title">{transaction ? 'Edit transaction' : 'Add transaction'}</h2>
        <button className="icon-button" type="button" aria-label="Close" disabled={saving} onClick={onClose}><X size={20}/></button></div>
      <div className="form-grid">
        <div className="segmented full" role="group" aria-label="Transaction type">
          {Object.entries(types).map(([key, label]) => <button key={key} type="button" aria-pressed={fields.type === key}
            onClick={() => selectType(key)}>{label}</button>)}
        </div>
        <label>Date<input name="date" type="date" min="2000-01-01" max="2099-12-31" value={fields.date} onChange={change} required/></label>
        <label>Amount (₹)<input name="amount" type="number" step="0.01" placeholder="0.00" inputMode="decimal" autoFocus value={fields.amount} onChange={change} required/></label>
        <label>Category<select value={creatingCategory ? 'new' : fields.category ? 'saved:' + fields.category : ''} onChange={selectCategory} required>
          <option value="" disabled>Choose a category</option>
          <option value="new">+ New category</option>
          {categories.filter((name) => !removed.includes(name) || (!creatingCategory && fields.category === name))
            .map((name) => <option key={name} value={'saved:' + name}>{name}</option>)}
        </select></label>
        {creatingCategory && <label>New category name<input name="category" placeholder="e.g. Pet care" maxLength={80} value={fields.category} onChange={change} required/></label>}
        {funds.length > 0 && <label>Record in<select name="fundId" value={fields.fundId || ''} onChange={change}>
          <option value="">Journal</option>
          {funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.name}</option>)}
        </select></label>}
        {categories.length > 0 && <details className="full category-settings">
          <summary>Manage categories</summary>
          <p>Changes apply immediately in this browser. Past transactions stay unchanged.</p>
          <ul>{categories.map((name) => <li key={name}>
            <span>{name}</span>
            <button type="button" className="text-button" disabled={saving} onClick={() => toggleCategory(name)}
              aria-label={(removed.includes(name) ? 'Restore ' : 'Remove ') + name}>
              {removed.includes(name) ? 'Restore' : 'Remove'}
            </button>
          </li>)}</ul>
        </details>}
        <label className="full">Description<input name="description" placeholder="Optional note" maxLength={150} value={fields.description} onChange={change}/></label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dialog-actions"><button className="button" type="button" disabled={saving} onClick={onClose}>Cancel</button>
        <button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save transaction'}</button></div>
    </form>
  </dialog>;
}
