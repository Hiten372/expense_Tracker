# Ledger performance report

## Local results

Node 24.22.1, MongoDB 8.3.16 on loopback, synthetic data only. Timings in ms include HTTP and JSON parsing. They exclude Next.js rendering, proxy and deployment latency. Auth numbers are single observations per run. Inserts are medians of 21 requests each, reads medians of 11 with 5,042 entries. The first and final runs had timing logs disabled.

| Operation | Before | After |
|---|---:|---:|
| Register | 457.1 | 470.6 |
| Login | 399.0 | 398.7 |
| First unknown email | 845.0 | 382.1 |
| Journal insert | 3.6 | 3.0 |
| Fund-linked insert | 5.1 | 4.6 |
| Transaction list (all vs first 30) | 58.0 | 3.8 |
| Full dashboard (three concurrent requests vs one) | 52.2 | 55.6 |

The page improvement comes from returning less data. An execution plan examined 31 documents for 30 entries. The dashboard still processes all rows. The combined endpoint reduces request count and JWT verifications but showed no local latency benefit. Small differences in writes and successful auth are inconclusive. Final inserts included retry keys. Do not extrapolate these numbers to production.

Five sequential bcrypt samples per factor gave these median hash / compare times in ms.

| Cost | Hash | Compare |
|---|---:|---:|
| 10 | 93 | 91 |
| 11 | 190 | 184 |
| 12 | 369 | 369 |

Keep 12 to preserve existing protection. In an instrumented run, a valid login spent 371 ms comparing and 11 ms looking up the account. Registration already performs one insert using the unique email index. Prechecking duplicates would add a read and still require handling duplicate keys.

## Changes and rollout

- server/controllers/authController.js uses a precomputed cost-12 dummy hash for unknown accounts. Keep its cost aligned with registration. server/middleware/session.js reuses the JWT secret key object. Cookie options, expiration, verification, validation and rate limiting remain in place.
- server/config/database.js shares in-flight initialization and resets on close or failure. server/index.js measures connection and index setup. Express already connected once before listening. The five-second selection timeout and driver pool defaults remain unchanged.
- server/models/transaction.js and server/services/mongoStore.js use the ownerId, date descending, _id descending index and lean queries. Confirm the compound index and unique email index are deployed. Existing databases retain the previous ownerId index until reviewed separately. User, fund and page queries select required fields. Fund ownership still uses the existing indexed existence check. Updates validate and return the modified record in one operation.
- server/controllers/transactionController.js changes GET /api/transactions to return mode, entries and nextCursor. Default limit is 30, allowed range 1-100. Pass the returned opaque cursor as ?cursor=...&limit=30 until nextCursor is null. External clients expecting all rows must follow pages. Sorting uses date then ID descending. Concurrent date edits may move rows between pages.
- server/app.js and client/src/services/server-ledger.js load GET /api/dashboard with one authenticated request and parallel reads. Full history preserves balances, charts, exports and search. Deploy API and client together to avoid truncation in older clients.
- client/src/layouts/LedgerLayout.jsx and client/src/components/TransactionDialog.jsx preserve pending rows and failed drafts, guard duplicate submits, memoize context and category scans, and send a random Idempotency-Key on create. A retry uses the same owner-scoped deterministic ID. Only a duplicate insert reads back the record. Changed payloads conflict. Protection lasts while the draft retains its key and the record exists. A fresh submission after reload has a new key.
- server/performance.js provides opt-in timings. server/middleware/errorHandler.js avoids logging raw exceptions. server/scripts/benchmark.js runs integration checks against a fresh disposable local mongod. Set MONGOD_BIN to the executable path and run node server/scripts/benchmark.js. The simulated 500 intentionally logs Request failed internal. Run npm test and npm run build separately.

## Production checks

Set LEDGER_TIMINGS=1 temporarily on the API. Compare operation durations and process uptime with browser network timings and hosting startup events. No production cold start was measured. Startup timing covers database setup, excluding platform wake-up and module loading. Keep the existing Next.js warmup. Place the API, Next.js and MongoDB close together. Use an always-on API if idle wake-up dominates. Reuse one pool per warm runtime and size maxPoolSize against database connection limits and peak instance count after measuring concurrency. Monitor CPU and bcrypt queueing before changing worker capacity. Large ledgers still need a separate summary and on-demand history design to reduce dashboard transfer and hydration.
