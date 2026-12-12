'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Wallet } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../services/auth.jsx';

export function AuthPage({ register = false, destination }) {
  const router = useRouter();
  const { authenticate } = useAuth();
  const alternate = (register ? '/login' : '/register') + '?' + new URLSearchParams({ next: destination });
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const title = register ? 'Create your account' : 'Sign in to Ledger';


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
      router.replace(destination);
    } catch (failure) {
      setError(failure.message);
      setPending(false);
    }
  }

  return <main className="session-state">
    <section className="panel auth-card">
      <span className="brand-icon"><Wallet size={23} aria-hidden="true" /></span>
      <h1>{title}</h1>
      <p>{register ? 'Create a private journal for your income, spending, and funds.' : 'Pick up where you left off in your personal ledger.'}</p>
      <form onSubmit={submit}>
        <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
        <div className="password-field">
          <label htmlFor="password">Password</label>
          <div><input id="password" name="password" type={showPassword ? 'text' : 'password'}
              autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 12 : undefined}
              aria-describedby={register ? 'password-hint' : undefined} required />
            <button type="button" className="icon-button" aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {register && <p id="password-hint">Use at least 12 characters.</p>}
        </div>
        {error && <p role="alert" className="form-error">{error}</p>}
        <button className="button primary" disabled={pending}>
          {pending ? (register ? 'Creating account…' : 'Signing in…') : (register ? 'Create account' : 'Sign in')}
        </button>
      </form>
      <p>{register ? 'Already have an account?' : 'New to Ledger?'}{' '}
        <Link href={alternate} className="text-button">
          {register ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </section>
  </main>;
}
