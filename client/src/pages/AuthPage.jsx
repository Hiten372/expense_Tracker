import React, { useEffect, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Wallet } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../services/auth.jsx';

export function AuthPage({ register = false }) {
  const { user, authenticate } = useAuth();
  const { state } = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const title = register ? 'Create your account' : 'Sign in to Ledger';

  useEffect(() => { document.title = title + ' | Ledger'; }, [title]);

  if (user) return <Navigate to={state?.from || '/'} replace />;

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const values = { email: data.get('email'), password: data.get('password') };
    if (new TextEncoder().encode(values.password).length > 72) {
      setError('Use a password no longer than 72 UTF-8 bytes.');
      return;
    }
    setPending(true);
    setError('');
    try {
      await authenticate(register ? 'register' : 'login', values);
    } catch (failure) {
      setError(failure.message);
      setPending(false);
    }
  }

  const fieldClass = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900';
  return <main className="grid min-h-dvh place-items-center bg-[#f4f7f6] px-4 py-8 text-slate-900">
    <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
      <span className="mb-5 grid size-12 place-items-center rounded-2xl bg-teal-800 text-white"><Wallet size={24} aria-hidden="true" /></span>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      <form className="mt-6 grid gap-4" onSubmit={submit}>
        <label className="grid gap-1.5 text-sm font-semibold">Email
          <input className={fieldClass} name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
        <div className="grid gap-1.5 text-sm">
          <label htmlFor="password" className="font-semibold">Password</label>
          <div className="relative">
            <input className={fieldClass + ' pr-12'} id="password" name="password" type={showPassword ? 'text' : 'password'}
              autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 12 : undefined}
              aria-describedby={register ? 'password-hint' : undefined} required />
            <button type="button" className="icon-button absolute top-1 right-1" aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {register && <p id="password-hint" className="text-xs text-slate-600">Use at least 12 characters.</p>}
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <button className="button primary min-h-11" disabled={pending}>
          {pending ? (register ? 'Creating account…' : 'Signing in…') : (register ? 'Create account' : 'Sign in')}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>
      <p className="mt-5 text-sm text-slate-600">
        {register ? 'Already have an account?' : 'New to Ledger?'}{' '}
        <Link to={register ? '/login' : '/register'} state={state} className="rounded font-semibold text-teal-800 hover:underline">
          {register ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </section>
  </main>;
}
