import { redirect } from 'next/navigation';
import { AuthPage } from '../views/AuthPage.jsx';
import { demoMode } from './api.js';
import { getSession } from './server-ledger.js';

export async function AuthScreen({ register, searchParams }) {
  if (demoMode) redirect('/');

  const { next } = await searchParams;
  const destination = typeof next === 'string' && /^\/(?![\/\\])/.test(next)
    && !/[\u0000-\u0020\\]/.test(next) ? next : '/';

  if (await getSession()) redirect(destination);
  return <AuthPage register={register} destination={destination} />;
}
