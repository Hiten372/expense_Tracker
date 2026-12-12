import { LedgerLayout } from '../../layouts/LedgerLayout.jsx';
import { AuthProvider, LoginRedirect } from '../../services/auth.jsx';
import { loadDashboard } from '../../services/server-ledger.js';
import { today } from '../../utils/ledger.js';

export default async function Layout({ children }) {
  const dashboard = await loadDashboard();
  if (!dashboard) return <LoginRedirect />;
  const { user, ledger } = dashboard;

  return <AuthProvider>
    <LedgerLayout key={user.id} user={user} ledger={ledger} initialDate={today()}>
      {children}
    </LedgerLayout>
  </AuthProvider>;
}
