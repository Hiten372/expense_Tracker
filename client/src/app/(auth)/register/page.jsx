import { AuthScreen } from '../../../services/auth-screen.jsx';

export const metadata = { title: 'Create your account' };

export default function Page({ searchParams }) {
  return <AuthScreen searchParams={searchParams} register />;
}
