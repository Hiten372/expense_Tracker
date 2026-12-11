import '../styles/global.css';

export const metadata = {
  title: { default: 'Ledger', template: '%s | Ledger' },
  description: 'Use Ledger to track your income, expenses, transfers, and savings funds.',
};

export const viewport = { themeColor: '#14213b' };

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
