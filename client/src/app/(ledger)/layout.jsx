import { LedgerLayout } from '../../layouts/LedgerLayout.jsx';
import { PublicEntry } from '../../views/LandingPage.jsx';
import { AuthProvider } from '../../services/auth.jsx';
import { loadDashboard } from '../../services/server-ledger.js';
import { today } from '../../utils/ledger.js';

export default async function Layout({ children }) {
  const dashboard = await loadDashboard();
  if (!dashboard) return <PublicEntry />;
  const { user, ledger } = dashboard;

  return <AuthProvider>
    <LedgerLayout key={user.id} user={user} ledger={ledger} initialDate={today()}>
      {children}
    </LedgerLayout>
  </AuthProvider>;
}
