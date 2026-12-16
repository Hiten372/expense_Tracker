'use client';

import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const dark = root.dataset.theme === 'dark' ||
      (!root.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.dataset.theme = dark ? 'light' : 'dark';
    try {
      localStorage.setItem('ledger-theme', root.dataset.theme);
    } catch {
      // Storage may be disabled. Keep the theme for this page.
    }
  }

  return <button type="button" className="icon-button theme-toggle" onClick={toggle}
    aria-label="Toggle night mode" title="Toggle night mode">
    <Moon size={19} /><Sun size={19} />
  </button>;
}
