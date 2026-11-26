# StorePilot Ledger Session Handoff

Status: active

## Goal

Implement the StorePilot Ledger Google Apps Script + Google Sheets application described in `tasks/plan.md`.

## Completed slice

- Added pure finance logic in `src/finance-core.js`.
- Added local tests in `tests/finance-core.test.js`.
- Added Apps Script equivalent finance helpers in `00_finance_core.gs`.
- Added spreadsheet schema and named-range setup in `11_setup.gs`.
- Added free Frankfurter FX fetch, daily trigger creation, and cached-rate reader in `04_exchange_rates.gs`.
- Added Apps Script web entry point in `Code.gs`.
- Added initial Midnight Ledger UI shell in `index.html`, `dashboard.html`, `head.html`, `styles.html`, and `app.html`.
- Added store persistence in `01_stores.gs`.
- Added capital/transaction persistence and automatic latest-rate fallback in `03_transactions.gs`.
- Added store and transaction forms plus recent-ledger rendering in `ledger.html`.
- Added specialized payout persistence and transaction linkage in `06_payouts.gs`.
- Added specialized Facebook ad-spend persistence and transaction linkage in `07_ads.gs`.
- Added payout and ad-spend entry forms in `operations.html`.
- Added recurring subscriptions, upcoming-bill queries, and reminder trigger support in `08_subscriptions.gs`.
- Added separate Shopify/global debt records and payment history in `09_debts.gs`.
- Added subscription and debt entry forms in `obligations.html`.
- Added product-purchase persistence and ledger linkage in `05_products.gs`.
- Added product cost entry form in `products.html`.
- Added server-side dashboard aggregation in `10_dashboard.gs`.
- Added store/month filters and live cash, expense, payout, currency, and ads Chart.js rendering in `app.html`.
- Added smoke data in `12_smoke.gs`, duplicate-reference protection, and debt progress/upcoming obligation views.
- Added Apps Script manifest and deployment instructions in `appsscript.json` and `README.md`.
- Fixed debt payments so they enter the cash ledger, made reminder creation idempotent, and added debt-progress unit coverage.
- Escaped user-controlled values before rendering them into dashboard HTML.
- Added estimated MAD, actual MAD settlement, and FX/bank adjustment fields for transaction-level reconciliation.
- Added a VM-based contract test for the Apps Script finance core in `tests/apps-script-core.test.js`.
- Added local `package.json` test command.

## Verification

- `npm test` — passed: 8 tests across the Node and Apps Script finance cores.
- `for f in *.gs; do node --check < "$f" || exit 1; done` — passed.
- Client JavaScript extraction syntax check — passed.
- `appsscript.json` JSON validation — passed.
- Browser smoke attempt — not completed: the container Chrome process fails with a crashpad/sandbox restriction before rendering the file.

## Current limitation

The Apps Script integration has not yet been deployed to a Google Sheet, so `SpreadsheetApp`, `UrlFetchApp`, `ScriptApp`, and `google.script.run` behavior still require an Apps Script environment check. The store, transaction, payout, ads, subscription, debt, and dashboard flows are implemented but not remotely exercised yet.

## Next action

Deploy to a test Google Sheet, run setup/FX/smoke flows, and perform browser QA before marking the goal complete. Local tests cannot prove Apps Script runtime behavior; the local Chrome smoke attempt is also unavailable in this container.
