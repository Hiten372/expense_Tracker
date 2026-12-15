import { notFound } from 'next/navigation';
import { OverviewPage } from '../../../views/OverviewPage.jsx';
import { TransactionsPage } from '../../../views/TransactionsPage.jsx';
import { AnalyticsPage } from '../../../views/AnalyticsPage.jsx';
import { FundsPage } from '../../../views/FundsPage.jsx';

export default async function DemoPage({ params }) {
  const { section = [] } = await params;
  if (!section.length) return <OverviewPage />;
  if (section.length !== 1) notFound();
  switch (section[0]) {
    case 'transactions': return <TransactionsPage />;
    case 'analytics': return <AnalyticsPage />;
    case 'funds': return <FundsPage />;
    default: notFound();
  }
}
