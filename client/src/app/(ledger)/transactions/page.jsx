import { TransactionsPage } from '../../../views/TransactionsPage.jsx';
import { requireSession } from '../../../services/server-ledger.js';

export const metadata = { title: 'Transactions' };

export default async function Page({ searchParams }) {
  await requireSession('/transactions', searchParams);
  return <TransactionsPage />;
}
