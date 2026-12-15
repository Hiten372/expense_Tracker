import { OverviewPage } from '../../views/OverviewPage.jsx';
import { cookies } from 'next/headers';

export async function generateMetadata() {
  const signedIn = (await cookies()).has('ledger_session');
  return { title: signedIn ? 'Overview' : { absolute: 'Ledger | Personal expense tracker' } };
}

export default function Page() {
  return <OverviewPage />;
}
