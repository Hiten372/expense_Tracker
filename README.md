# Ledger Expense Tracker

Ledger is a personal finance dashboard built with React, Express, and MongoDB. It tracks income, expenses, and transfers in Indian rupees. A private hosted demo uses the same React UI with a separate fictional dataset.

## Run on Windows

Use Node.js 24 and a running MongoDB instance. From the project root, install dependencies and create the server configuration.

```powershell
npm.cmd ci
Copy-Item server/.env.example server/.env
```

In `server/.env`, set `MONGODB_URI` to your database URL, such as `mongodb://127.0.0.1:27017/ledger`. Set `JWT_SECRET` to a random secret of at least 32 bytes. You can generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

```powershell
npm.cmd run build
npm.cmd start
```

Open [http://localhost:3001](http://localhost:3001) and register an account. For development with live reload, run `npm.cmd run server` and `npm.cmd run dev` in separate terminals, then open [http://localhost:5173](http://localhost:5173). On macOS and Linux, use `npm` and `cp` in place of `npm.cmd` and `Copy-Item`.

## How the app works

- **Overview** shows your journal’s closing balance, income, expenses, transfers, six- or twelve-month cash flow, category breakdown, and recent activity.
- **Transactions** provides daily, monthly, yearly, and all-time views, along with text search, type and category filters, editing, and deletion. Yearly balances open into the selected month. Export CSV or use **Print / PDF** to save the selected report from the browser.
- **Analytics** shows monthly or all-time income, expenses, and transfer categories. Select a category to inspect its transactions.
- **Funds** tracks separate balances and activity for named funds. Record an entry in the journal or directly against a fund. Fund activity is excluded from journal totals. Transfers do not count as income or expenses.

The React client calls the original Express API in `server/`. The local backend uses bcrypt for passwords, HTTP-only JWT session cookies, and owner-scoped MongoDB records. Amounts are stored in integer paise. The original transaction and fund models and endpoints remain compatible with existing records. Use HTTPS when running with `NODE_ENV=production`.

To attach legacy unowned MongoDB records to an account, register first, then run `npm.cmd run claim-ledger -- owner@example.com` with that account’s email.

## Private hosted demo

The hosted demo uses ChatGPT sign-in and stores each visitor’s demo records separately in Cloudflare D1. Sample records are created on first access, and edits persist there. The demo has no connection to your MongoDB database. The source for that deployment is in `site/`, with its database schema in `drizzle/`. Run `npm run build:site` to generate the deployable worker in `dist/server/`.
