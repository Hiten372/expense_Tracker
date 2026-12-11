import { FundsPage } from '../../../views/FundsPage.jsx';
import { requireSession } from '../../../services/server-ledger.js';

export const metadata = { title: 'Funds' };

export default async function Page({ searchParams }) {
  await requireSession('/funds', searchParams);
  return <FundsPage />;
}
