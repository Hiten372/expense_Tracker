import { OverviewPage } from '../../views/OverviewPage.jsx';
import { requireSession } from '../../services/server-ledger.js';

export const metadata = { title: 'Overview' };

export default async function Page({ searchParams }) {
  await requireSession('/', searchParams);
  return <OverviewPage />;
}
