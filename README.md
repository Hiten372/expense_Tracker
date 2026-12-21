# Ledger Expense Tracker

Ledger tracks income, expenses, transfers and savings funds in Indian rupees. The Next.js client connects to an Express API backed by MongoDB.

## Try the demo

With Node.js 24 and npm installed, run these commands from the repository root. On Windows PowerShell, use `npm.cmd` if script execution is restricted.

```sh
npm ci
npm run dev
```

Open [the guest demo](http://127.0.0.1:5173/demo) to explore six months of fictional transactions and funds without an account. Edits stay in memory until you refresh or exit the demo. They never carry over to a registered account.

## Run with your own data

1. Install dependencies with `npm ci` if you skipped the demo. Start MongoDB locally or use a hosted database.
2. If `server/.env` does not exist, copy `server/.env.example` to `server/.env`.
3. Uncomment `MONGODB_URI` and set it to your connection string. The example uses `mongodb://127.0.0.1:27017/ledger`.
4. Set `JWT_SECRET` to a random secret. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
5. Run `npm run server` in one terminal. Keep it running and start `npm run dev` in a second terminal if the client is not already running.

Open [Ledger](http://127.0.0.1:5173) and register an account. Next.js forwards requests under `/api` to Express at `http://127.0.0.1:3001`.

### Production build

Keep the API running. Stop the development client, then run `npm run build` followed by `npm start`. The built client uses the same port, 5173.

If the API runs elsewhere, set `LEDGER_API_ORIGIN` in `client/.env.local` or the hosting environment before starting development or building. Use the origin without `/api`. Vercel requires a public HTTPS origin.

## How the app works

- **Overview** shows your journal’s closing balance, income, expenses, transfers, six- or twelve-month cash flow, category breakdown, and recent activity.
- **Transactions** provides daily, monthly, yearly, and all-time views, along with text search, type and category filters, editing, and deletion. Yearly balances open into the selected month. Export CSV or use **Print / PDF** to save the selected report from the browser.
- **Analytics** shows monthly, yearly or all-time income, expenses, and transfer categories. Select a category to inspect its transactions.
- **Funds** tracks separate balances and activity for named funds. Record an entry in the journal or directly against a fund. Fund activity is excluded from journal totals. Transfers do not count as income or expenses.

The local backend uses bcrypt for passwords, HTTP-only JWT session cookies, and owner-scoped MongoDB records. Amounts are stored in integer paise. Use HTTPS when running with `NODE_ENV=production`.

To attach legacy unowned MongoDB records to an account, register first, then run `npm.cmd run claim-ledger -- owner@example.com` with that account’s email.

## Smart spending insights

Open **Overview** and choose Monthly, Yearly or All time in **Smart spending insights**. Monthly and Yearly use the month and year selected on Overview. Monthly includes comparisons and habits. Longer periods show category share, savings rate and estimated savings across the selected range. **View all insights** expands the ranked list. Select a card to inspect related transactions. Insights refresh after confirmed saves and deletes.

The monthly endpoint requires a session cookie. Example request — `GET /api/insights?year=2026&month=3&timeZone=Asia%2FKolkata`. You can also supply a combined month such as 2026-03. Missing fields default to the current local period. The dashboard passes the browser time zone. The API defaults to Asia/Kolkata.

The query selects the signed-in user's journal income and expenses for the selected month and up to six preceding months. It excludes transfers and funds. Comparisons match elapsed days for partial months and use full historical months. Refunds reduce spending without counting as purchases. Results are calculated on demand. If the monthly endpoint returns 404, Overview uses the same calculations on the loaded journal.

## Verification

Run `npm test` and `npm run build` at the repository root. For manual checks use a test account.

| Check | How to verify |
| --- | --- |
| Spending and savings | Enter salary and two expense categories in consecutive months. Increase one category by 25% and check category change, net savings and savings rate. |
| Saving opportunities and share | Spend ₹400 on Shopping and ₹600 on Housing. Expect ₹80 estimated savings at 20%, alternatives of ₹40 and ₹60, and Housing at 60%. |
| Outliers | Enter five ₹100 purchases in one category in preceding months and one ₹300 purchase this month. Expect a 3× median warning. |
| Forecast | After a week of history with expenses on three distinct days, check total spending divided by elapsed days times days in the month. |
| Habits | After day 14, compare four or more purchase dates including weekdays and weekends. Repeat a matching payment once in each of three months around the same date to check possible subscriptions. |
| Achievements | Reduce category spending, increase net savings or leave two completed days without purchases after recorded activity. Expand the list to see improvements. |
| Isolation and refresh | Add, edit and delete a purchase. Check its related rows. Transfers and fund entries should have no effect. Check a second account for isolation. |
| Empty and error states | Select an empty month. Block the insights request in developer tools, switch months, then unblock and retry. Other Overview sections should stay usable. |

Unusual purchases rank first, followed by spending increases of at least 20%, discretionary saving estimates, general observations and improvements. Suggestions use English category names and require at least 10% of expenses. Outliers require five previous purchases, at least twice the median and more than three scaled median absolute deviations above it.
