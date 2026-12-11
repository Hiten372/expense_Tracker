import { redirect } from 'next/navigation';
import { LedgerLayout } from '../../layouts/LedgerLayout.jsx';
import { AuthProvider } from '../../services/auth.jsx';
import { getLedger, getSession } from '../../services/server-ledger.js';
import { today } from '../../utils/ledger.js';

export default async function Layout({ children }) {
  const session = await getSession();
  if (!session) return children;

  const ledger = await getLedger(session.cookie);
  if (!ledger) redirect('/login');

  return <AuthProvider>
    <LedgerLayout key={session.user.id} user={session.user} ledger={ledger} initialDate={today()}>
      {children}
    </LedgerLayout>
  </AuthProvider>;
}
