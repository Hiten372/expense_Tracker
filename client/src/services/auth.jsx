import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState({ loading: true, user: null, error: '' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    function expire() {
      setSession({ loading: false, user: null, error: '' });
    }
    window.addEventListener('ledger:session-expired', expire);
    api('/auth/me', { signal: request.signal }).then(({ user }) => {
      if (!request.signal.aborted) setSession({ loading: false, user, error: '' });
    }).catch((error) => {
      if (!request.signal.aborted) setSession({ loading: false, user: null, error: error.status === 401 ? '' : error.message });
    });
    return () => {
      request.abort();
      window.removeEventListener('ledger:session-expired', expire);
    };
  }, [attempt]);

  async function authenticate(action, values) {
    const { user } = await api('/auth/' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    setSession({ loading: false, user, error: '' });
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    setSession({ loading: false, user: null, error: '' });
  }

  function retry() {
    setSession({ loading: true, user: null, error: '' });
    setAttempt((value) => value + 1);
  }

  return <AuthContext.Provider value={{ ...session, authenticate, logout, retry }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
