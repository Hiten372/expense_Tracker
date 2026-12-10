# Ledger

A personal expense tracker built with React, Express, Node.js and MongoDB through Mongoose.

## Project layout

- `client/` contains the React and Vite app, with UI components, styles, API calls, and formatting utilities under `src/`.
- `server/` contains the Express app, with database configuration, routes, controllers, Mongoose models, middleware, and storage and import services.

## Run on Windows

Configure `MONGODB_URI` and a random `JWT_SECRET` of at least 32 bytes in `server/.env`, then run these commands from the project root.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd start
```

Open [Ledger](http://localhost:3001). For development, run `npm.cmd run server` and `npm.cmd run dev` in separate terminals and open [Vite](http://localhost:5173).

## Accounts

Register to create a private ledger. Passwords are hashed with bcrypt, and JWT sessions use an HTTP-only cookie. Use HTTPS when running with `NODE_ENV=production`.

Records created before accounts were introduced stay unassigned until you link them to their owner. After registering the intended account, run this command once from the project root:

```powershell
npm.cmd run claim-ledger -- owner@example.com
```

## Storage

Ledger listens on the loopback interface and stores its transactions and funds in MongoDB.

For a new setup, copy `server/.env.example` to `server/.env` and set `MONGODB_URI`. For a local MongoDB server, the value would look like this:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/ledger
```

Use the Journal to review daily or monthly activity and to open a month from the yearly balance table. Carry forward includes earlier income and expenses. Charts shows monthly or all-time category totals with transaction details. Funds lets you create named funds, assign income and expenses to each fund, review their balances and monthly cash flow, and inspect fund activity. Fund transactions appear in Funds. Journal balances, Charts, and Search use transactions recorded in the Journal. Search across all dates and export the current selection to CSV or use Print / PDF to save a report from your browser. Amounts use INR and are stored in paise.

