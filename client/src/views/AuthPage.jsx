'use client';
import ThemeToggle from '../components/ThemeToggle.jsx';
import React, { useState } from 'react';
import { Eye, EyeOff, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '../services/auth.jsx';

export function AuthPage({ register = false, destination }) {
  const { authenticate } = useAuth();
  const alternate = (register ? '/login' : '/register') + '?' + new URLSearchParams({ next: destination });
  const [showPassword, setShowPassword] = useState(false);
  const [stage, setStage] = useState('idle');
  const pending = stage !== 'idle';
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
    setStage('authenticating');
    setError('');
    try {
      await authenticate(register ? 'register' : 'login', values);
      setStage('loading');
      window.location.replace(destination);
    } catch (failure) {
      setError(failure.message);
      setStage('idle');
    }
  }

  return <main className="session-state">
    <section className="panel auth-card">
          <ThemeToggle />
      <Link href="/" className="brand-icon" aria-label="Ledger home"><Wallet size={23} aria-hidden="true" /></Link>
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
        <button className="button primary" disabled={pending} aria-live="polite">
          {stage === 'loading' ? 'Opening your ledger…' :
            pending ? (register ? 'Creating account…' : 'Signing in…') : (register ? 'Create account' : 'Sign in')}
        </button>
      </form>
      <div className="try-demo">
        <Link href="/demo" className="button" prefetch={false}>Try demo</Link>
        <p>Explore sample data without an account. Changes reset on refresh or exit.</p>
      </div>
      <p>{register ? 'Already have an account?' : 'New to Ledger?'}{' '}
        <Link href={alternate} className="text-button">
          {register ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </section>
  </main>;
}
