'use client';

import { demoMode } from '../services/api.js';

export default function ErrorPage() {
  return <main className="session-state">
    <section className="panel empty-state">
      <h1>Ledger is unavailable</h1>
      <p role="alert">Couldn?t load your ledger. Please try again.</p>
      {demoMode && <a className="button primary" href="/signin-with-chatgpt?return_to=/" target="_top">Sign in with ChatGPT</a>}
      <button className="button" onClick={() => window.location.reload()}>Try again</button>
    </section>
  </main>;
}
