import { AuthProvider } from '../../services/auth.jsx';

export default function AuthLayout({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}
