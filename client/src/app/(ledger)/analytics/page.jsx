import { AnalyticsPage } from '../../../views/AnalyticsPage.jsx';
import { requireSession } from '../../../services/server-ledger.js';

export const metadata = { title: 'Analytics' };

export default async function Page({ searchParams }) {
  await requireSession('/analytics', searchParams);
  return <AnalyticsPage />;
}
