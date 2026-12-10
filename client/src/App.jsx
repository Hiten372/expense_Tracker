import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LedgerLayout } from './layouts/LedgerLayout.jsx';
import { JournalPage } from './pages/JournalPage.jsx';
import { ChartsPage } from './pages/ChartsPage.jsx';
import { FundsPage } from './pages/FundsPage.jsx';
import { SearchPage } from './pages/SearchPage.jsx';

import { AuthProvider, useAuth } from './services/auth.jsx';
import { AuthPage } from './pages/AuthPage.jsx';

function SessionRoutes() {
  const { user, loading, error, retry } = useAuth();
  const location = useLocation();
  if (loading || error) return <main className="grid min-h-dvh place-items-center bg-[#f4f7f6] p-4">
    {error ? <div className="panel flex flex-col items-start gap-3 p-5"><p role="alert">{error}</p>
      <button className="button" onClick={retry}>Try again</button></div> : <p role="status">Checking your session…</p>}
  </main>;
  const privateLayout = user ? <LedgerLayout /> :
    <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  return <Routes>
    <Route path="/login" element={<AuthPage key="login" />} />
    <Route path="/register" element={<AuthPage key="register" register />} />
    <Route element={privateLayout}>
      <Route index element={<JournalPage />} />
      <Route path="charts" element={<ChartsPage />} />
      <Route path="funds" element={<FundsPage />} />
      <Route path="search" element={<SearchPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider><SessionRoutes /></AuthProvider>
    </BrowserRouter>
  );
}
