'use client';

import React, { createContext, useContext, useEffect } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  useEffect(() => {
    function expire() {
      const next = window.location.pathname + window.location.search;
      window.location.replace('/login?' + new URLSearchParams({ next }));
    }
    window.addEventListener('ledger:session-expired', expire);
    return () => window.removeEventListener('ledger:session-expired', expire);
  }, []);

  async function authenticate(action, values) {
    await api('/auth/' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    window.location.replace('/login');
  }

  return <AuthContext.Provider value={{ authenticate, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
