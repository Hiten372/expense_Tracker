import { AuthScreen } from '../../../services/auth-screen.jsx';

export const metadata = { title: 'Sign in to Ledger' };

export default function Page({ searchParams }) {
  return <AuthScreen searchParams={searchParams} />;
}
