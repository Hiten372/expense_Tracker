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

## Smart spending insights

Open **Analytics** and choose Monthly, Yearly or All time. Monthly includes comparisons and habits. Longer periods show category share, savings rate and estimated savings across the selected range. **View all insights** expands the ranked list. Select a card to inspect related transactions. Insights refresh after confirmed saves and deletes.

The session cookie protects GET /api/insights?year=2026&month=3&timeZone=Asia%2FKolkata. You can also supply a combined month such as 2026-03. Missing fields default to the current local period. The dashboard passes the browser time zone. The API defaults to Asia/Kolkata.

The query selects the signed-in user's journal income and expenses for the selected month and up to six preceding months. It excludes transfers and funds. Comparisons match elapsed days for partial months and use full historical months. Refunds reduce spending without counting as purchases. Results are calculated on demand. If the monthly endpoint returns 404, Analytics uses the same calculations on the loaded journal.

### Verification

Run npm test and npm run build at the repository root. For manual checks use a test account.

| Check | How to verify |
| --- | --- |
| Spending and savings | Enter salary and two expense categories in consecutive months. Increase one category by 25% and check category change, net savings and savings rate. |
| Saving opportunities and share | Spend ₹400 on Shopping and ₹600 on Housing. Expect ₹80 estimated savings at 20%, alternatives of ₹40 and ₹60, and Housing at 60%. |
| Outliers | Enter five ₹100 purchases in one category in preceding months and one ₹300 purchase this month. Expect a 3× median warning. |
| Forecast | After a week of history with expenses on three distinct days, check total spending divided by elapsed days times days in the month. |
| Habits | After day 14, compare four or more purchase dates including weekdays and weekends. Repeat a matching payment once in each of three months around the same date to check possible subscriptions. |
| Achievements | Reduce category spending, increase net savings or leave two completed days without purchases after recorded activity. Expand the list to see improvements. |
| Isolation and refresh | Add, edit and delete a purchase. Check its related rows. Transfers and fund entries should have no effect. Check a second account for isolation. |
| Empty and error states | Select an empty month. Block the insights request in developer tools, switch months, then unblock and retry. Other Analytics sections should stay usable. |

Unusual purchases rank first, followed by spending increases of at least 20%, discretionary saving estimates, general observations and improvements. Suggestions use English category names and require at least 10% of expenses. Outliers require five previous purchases, at least twice the median and more than three scaled median absolute deviations above it.

## Try Ledger without an account

Choose **Try demo** on the sign-in or registration page, or visit /demo. The demo uses six months of fictional journal and fund activity. You can edit sample transactions, create funds and explore Analytics. Changes stay in memory while navigating the demo. Refresh or choose **Exit demo** to start over. Demo data never transfers into a real account.
