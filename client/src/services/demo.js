import { parseTransaction } from '../../../server/middleware/validateTransaction.js';

export function sampleLedger(today) {
  const funds = [{ id: 'emergency', name: 'Emergency savings' }, { id: 'trip', name: 'Goa trip' }];
  const entries = [];
  const [year, month] = today.split('-').map(Number);
  for (let i = 5; i >= 0; i--) {
    function add(day, type, category, description, rupees, fundId = null) {
      const date = new Date(Date.UTC(year, month - 1 - i, day)).toISOString().slice(0, 10);
      if (date > today) return;
      entries.push({ id: 'sample-' + entries.length, date, type, category, description, cents: rupees * 100, fundId });
    }
    add(1, 'income', 'Salary', 'Monthly salary', 54000);
    add(1, 'expense', 'Groceries', 'Fresh produce', 850 + i * 40);
    add(2, 'expense', 'Housing', 'Apartment rent', 14500);
    add(2, 'income', 'Other income', 'Monthly deposit', 3000, 'emergency');
    add(3, 'income', 'Other income', 'Trip savings', 1800, 'trip');
    add(4, 'expense', 'Transport', 'Metro pass', 1200);
    add(5, 'expense', 'Entertainment', 'Music subscription', 119);
    add(7, 'expense', 'Food and dining', 'Weekend brunch', 960 + i * 55);
    add(9, 'expense', 'Utilities', 'Electricity bill', 1420 + i * 86);
    add(11, 'expense', 'Shopping', 'Clothing', 2450 + i * 150);
    add(13, 'expense', 'Groceries', 'Weekly groceries', 1700 + i * 95);
    add(15, 'income', 'Freelance', 'Design project', 5000 + i * 350);
    add(19, 'expense', 'Food and dining', 'Dinner with friends', 1300 + i * 35);
    add(23, 'expense', 'Transport', 'Taxi rides', 680);
    add(26, 'expense', 'Shopping', 'Home supplies', 1100 + i * 120);
  }
  return { entries, funds };
}

// LedgerLayout owns all edits. Never forward guest requests to the account API.
export async function demoRequest(path, { method, body } = {}) {
  const values = body && JSON.parse(body);
  if (path === '/funds' && method === 'POST') {
    return { id: crypto.randomUUID(), name: values.name.trim() };
  }
  const match = /^\/transactions\/([^/]+)$/.exec(path);
  if (match && method === 'DELETE') return null;
  if ((match && method === 'PUT') || (path === '/transactions' && method === 'POST')) {
    const item = parseTransaction(values);
    if (!item) throw new Error('Check the date, category and amount.');
    return { id: match ? decodeURIComponent(match[1]) : crypto.randomUUID(), ...item };
  }
  throw new Error('This action is unavailable in the demo.');
}
