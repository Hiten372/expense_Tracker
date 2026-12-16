'use client';

import ThemeToggle from '../components/ThemeToggle.jsx';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Wallet, Plus, TrainFront, ShoppingBasket, Coffee, Utensils,
  ReceiptText, Search, ChartColumn, ScanSearch, PiggyBank, FileDown } from 'lucide-react';
import { LoginRedirect } from '../services/auth.jsx';
import { sampleLedger } from '../services/demo.js';
import { money, summarize } from '../utils/ledger.js';
import styles from '../styles/landing.module.css';

const purchases = [
  [Coffee, 'Filter coffee', 85],
  [TrainFront, 'Metro rides', 120],
  [ShoppingBasket, 'Groceries', 680],
  [Utensils, 'Lunch', 315],
];

function Brand() {
  return <a className={styles.brand} href="#home"><Wallet size={29} strokeWidth={2.4} /> Ledger</a>;
}

function Desk() {
  return <div className={styles.desk} aria-hidden="true">
    <div className={styles.book}><div /></div>
    <div className={styles.ticket}><TrainFront size={28} /><b>METRO</b><span>DAY PASS</span><i /></div>
    <div className={styles.paper}>
      <div className={styles.receipt}>
        <div className={styles.receiptLogo}><Wallet size={23} /> Ledger</div>
        <div className={styles.receiptDate}>Daily expenses &nbsp; / &nbsp; 14 Jun</div>
        <div className={styles.items}>
          {purchases.map(([Icon, title, cost]) => <div key={title}><Icon size={18} strokeWidth={1.7} />{title}<b>{money(cost * 100)}</b></div>)}
        </div>
        <div className={styles.total}>Total <strong>{money(purchases.reduce((sum, row) => sum + row[2], 0) * 100)}
          <svg viewBox="0 0 138 56" fill="none"><path d="M116 9C83 -4 10 6 5 28S52 60 108 46C145 37 145 14 101 9C74 6 48 10 32 15" stroke="#e7633e" strokeWidth="3" strokeLinecap="round" /></svg>
        </strong></div>
        <div className={styles.barcode} />
      </div>
      <div className={styles.tape} />
    </div>
    <div className={styles.pen}><i /></div>
    <div className={styles.coin}>₹</div>
    <div className={styles.smallCoin}>₹</div>
  </div>;
}

const sections = [
  ['Transactions', 'Find the little things.', 'Record a payment in rupees, add a note and pick a category. Search by name or date the next time you wonder what you paid.', '/demo/transactions'],
  ['Analytics', 'See where it adds up.', 'Compare months, check your biggest spending categories and spot recurring payments. Switch to a yearly view for the bigger picture.', '/demo/analytics'],
  ['Funds', 'Keep savings separate.', 'Set aside money for a trip or an emergency. Each fund has its own balance and history, separate from daily expenses.', '/demo/funds'],
];
const { entries, funds } = sampleLedger('2026-06-30');
const june = entries.filter((item) => !item.fundId && item.date.startsWith('2026-06'));
const expenses = june.filter((item) => item.type === 'expense');
const totals = summarize(june);
const groups = [...new Set(expenses.map((r) => r.category))].map((name) =>
  [name, summarize(expenses.filter((r) => r.category === name)).expense]).sort((a, b) => b[1] - a[1]);

function Tour() {
  const [active, setActive] = useState(0);
  const [name, title, body, path] = sections[active];
  return <section id="tour" className={styles.tour} aria-label="Product tour">
    <div className={styles.wrap}>
      <div className={styles.switcher}>
        {sections.map(([label], index) => <button key={label} aria-pressed={active === index}
          onClick={() => setActive(index)}>{label}</button>)}
      </div>
      <div className={styles.spread} aria-live="polite">
        <div><h2>{title}</h2><p>{body}</p>
          <Link href={path}>Explore {name.toLowerCase()} <ArrowUpRight size={18} /></Link>
        </div>
        <div className={styles.preview}>
          <div className={styles.caption}><b>{name}</b><span>Sample · Jun 2026</span></div>
          {active === 0 && june.slice(-5).reverse().map((item) => <div key={item.id} className={styles.row}>
            <small>{item.date.slice(-2)} Jun</small><span>{item.description}</span>
            <b className={item.type === 'income' ? styles.income : ''}>{item.type === 'income' ? '+' : '−'}{money(item.cents)}</b>
          </div>)}
          {active === 1 && groups.slice(0, 4).map(([category, cents]) => <div key={category} className={styles.bar}>
            <div>{category}<b>{money(cents)}</b></div><meter min="0" max={totals.expense} value={cents} aria-label={category} />
          </div>)}
          {active === 2 && funds.map((fund) => {
            const balance = summarize(entries.filter((item) => item.fundId === fund.id));
            return <div key={fund.id} className={styles.fund}><Wallet />{fund.name}<b>{money(balance.income - balance.expense)}</b></div>;
          })}
        </div>
      </div>
    </div>
  </section>;
}

const features = [
  [ReceiptText, 'Daily entries', 'Log income, expenses and transfers in rupees. Add a note or create your own category.', '/demo/transactions'],
  [Search, 'Transaction search', 'Find a payment by date, category or description, even if you only remember part of the name.', '/demo/transactions?search=1'],
  [ChartColumn, 'Spending reports', 'Compare income and expenses by month or year. Pick a category to see the purchases behind its total.', '/demo/analytics'],
  [ScanSearch, 'Smart insights', 'Spot unusually large purchases and possible subscriptions as your transaction history grows.', '/demo/analytics#smart-title'],
  [PiggyBank, 'Savings funds', 'Give your holiday and emergency savings their own balances, separate from everyday spending.', '/demo/funds'],
  [FileDown, 'CSV and PDF exports', 'Choose a date range, then download a spreadsheet or use Print to save a PDF.', '/demo/transactions'],
];

const shopping = expenses.filter((item) => item.category === 'Shopping');
const shoppingTotal = summarize(shopping).expense;

function InsightExample() {
  const [cut, setCut] = useState(20);
  const savings = Math.round(shoppingTotal * cut / 100);
  return <aside className={styles.example} aria-labelledby="insight-example">
    <div>
      <span><ScanSearch size={19} aria-hidden="true" /> Smart insights · Sample for June 2026</span>
      <h3 id="insight-example">What if you spent less on shopping?</h3>
      <p>In June, you spent {money(shoppingTotal)} on shopping, including {money(shopping[0].cents)} on clothing and {money(shopping[1].cents)} on home supplies.</p>
      <Link href="/demo/analytics#smart-title">Explore smart insights <ArrowUpRight size={17} /></Link>
    </div>
    <div className={styles.estimate}>
      <div role="group" aria-label="Reduce shopping by">
        {[10, 15, 20].map((rate) => <button key={rate} type="button" aria-pressed={cut === rate}
          onClick={() => setCut(rate)}>{rate}% less</button>)}
      </div>
      <output aria-live="polite">
        <strong>{money(savings)}</strong> estimated savings
        <small>Shopping would drop to {money(shoppingTotal - savings)} for the month.</small>
      </output>
    </div>
  </aside>;
}

function Features() {
  return <section id="features" aria-labelledby="features-title" className={styles.wrap + ' ' + styles.features}>
    <h2 id="features-title">What you can do with Ledger</h2>
    <p>Choose a feature to try it with sample data.</p>
    <div className={styles.featureGrid}>
      {features.map(([Icon, name, description, href]) => (
        <Link key={name} href={href} prefetch={false} className={styles.feature}>
          <Icon size={27} strokeWidth={1.7} aria-hidden="true" />
          <h3>{name}<ArrowUpRight size={18} aria-hidden="true" /></h3>
          <p>{description}</p>
        </Link>
      ))}
    </div>
    <InsightExample />
  </section>;
}

const questions = [
  ['Can I try Ledger without signing up?', <>Yes. <Link href="/demo">Open the demo</Link> to explore six months of sample transactions. Your edits reset when you refresh or leave.</>],
  ['Do I need to link my bank account?', 'No. You enter transactions yourself. Ledger never asks for bank credentials or access to your messages.'],
  ['Can I download my transactions?', 'Yes. Choose a date range in Transactions, then export a CSV or use Print to save a PDF.'],
  ['How do I keep my own records?', <> <Link href="/register">Create an account</Link> to start a blank ledger. Your sample transactions stay in the demo.</>],
];

export function PublicEntry() {
  const pathname = usePathname();
  if (pathname !== '/') return <LoginRedirect />;
  return <div className={styles.site} id="home">
    <header className={styles.wrap}>
      <Brand />
      <nav aria-label="About Ledger"><a href="#tour">Product tour</a><a href="#features">Features</a><a href="#faq">FAQ</a></nav>
      <div className={styles.account}>
          <ThemeToggle /><Link href="/login">Sign in</Link><Link className={styles.primary} href="/register">Get started</Link></div>
    </header>
    <main>
      <section className={styles.wrap + ' ' + styles.hero}>
        <div className={styles.copy}>
          <h1>Where did my<br /><em>money go?</em></h1>
          <p>From your morning coffee to the month’s rent, track every rupee and see what’s left to save.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/register">Start tracking <ArrowRight size={19} /></Link>
            <Link href="/demo" className={styles.demo}>Try the demo <ArrowUpRight size={18} /></Link>
          </div>
        </div>
        <Desk />
      </section>
      <Tour />
      <Features />
      <section id="faq" className={styles.wrap + ' ' + styles.faq}>
        <h2>Good to know.</h2>
        <div>{questions.map(([question, answer]) => <details key={question}><summary>{question}<Plus size={20} /></summary><p>{answer}</p></details>)}</div>
      </section>
    </main>
    <footer className={styles.wrap}><Brand /><Link href="/login">Sign in</Link><Link href="/register">Create account <ArrowUpRight size={16} /></Link></footer>
  </div>;
}

