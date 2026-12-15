import { LedgerLayout } from '../../layouts/LedgerLayout.jsx';
import { AuthProvider } from '../../services/auth.jsx';
import { sampleLedger } from '../../services/demo.js';
import { today } from '../../utils/ledger.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Try Ledger' };

export default function DemoLayout({ children }) {
  const date = today();
  return <AuthProvider guest>
    <LedgerLayout user={{ id: 'demo' }} ledger={sampleLedger(date)} initialDate={date}>
      {children}
    </LedgerLayout>
  </AuthProvider>;
}
