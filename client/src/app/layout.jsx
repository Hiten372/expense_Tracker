import '../styles/global.css';

export const metadata = {
  title: { default: 'Ledger', template: '%s | Ledger' },
  description: 'Use Ledger to track your income, expenses, transfers, and savings funds.',
};

export const viewport = { themeColor: '#0c3029' };

export default function RootLayout({ children }) {
  return <html lang="en" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: `
        try {
          const theme = localStorage.getItem('ledger-theme');
          if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme;
        } catch {}
      ` }} />
    </head>
    <body>{children}</body></html>;
}
