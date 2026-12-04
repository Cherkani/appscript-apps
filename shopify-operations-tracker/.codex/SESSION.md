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
- Added `.clasp.json`, `.claspignore`, and `upload-to-appscript.sh` configured for the provided Apps Script project.
- Added `.mcp.json` for Chrome DevTools MCP `--autoConnect` using the signed-in testing browser.
- Expanded `12_smoke.gs` to seed five demo Shopify stores/accounts with capital, products, payouts, ads, subscriptions, debts, debt payments, withdrawals, and three demo FX rates.
- Fixed sidebar navigation: all targets now resolve, sections scroll into view, active state updates, and keyboard focus remains visible.
- Added local `package.json` test command.
- Added direct Apps Script entry points `createStorePilotSheets()` and
  `fillStorePilotDemoData()` for one-click setup and protected five-account
  demo loading.
- Added a dashboard `Load demo data` button that invokes the protected demo
  loader and refreshes the KPIs/charts.
- Changed all money-entry save paths to fetch a live Frankfurter currency rate
  at save time when no manual rate is supplied. Each saved record keeps its
  original amount, `rateToMad`, and calculated `madAmount`; live-rate failures
  stop the save with a retry/manual-rate message.
- Corrected the UI so cached dashboard rates are no longer prefilled into save
  forms; blank rate fields now trigger the live save-time fetch, while a typed
  rate remains an explicit manual override.
- Fixed nested Apps Script HTML includes so ledger, operations, products, and
  obligations render as sections instead of literal `<?!= include(...) ?>`
  text.
- Split the UI into separate sidebar-routed views for Overview, Transactions,
  Payouts, Ad Spend, Products, Subscriptions, and Debts.

## Verification

- `npm test` — passed: 8 tests across the Node and Apps Script finance cores.
- `for f in *.gs; do node --check < "$f" || exit 1; done` — passed.
- Client JavaScript extraction syntax check — passed.
- `appsscript.json` JSON validation — passed.
- `clasp status` — passed; upload set resolves to the intended root `.gs`/`.html` files.
- `clasp push` — stopped safely with `No credentials found`.
- Remote debugging checkbox was confirmed enabled in Chrome, but `127.0.0.1:9222` is not reachable from the agent sandbox; browser MCP reconnect is required.
- Rich demo seed source and all local tests/syntax checks — passed; the seed itself still requires Apps Script runtime execution.
- Wrapper entry points, README instructions, automated tests, and all `.gs`
  syntax checks — passed.
- Browser smoke attempt — not completed: the container Chrome process fails with a crashpad/sandbox restriction before rendering the file.

## Current limitation

The Apps Script integration has not yet been deployed to a Google Sheet, so `SpreadsheetApp`, `UrlFetchApp`, `ScriptApp`, and `google.script.run` behavior still require an Apps Script environment check. The store, transaction, payout, ads, subscription, debt, and dashboard flows are implemented but not remotely exercised yet.

## Next action

Run `clasp login` with the Google account that owns the script, then `./upload-to-appscript.sh`; after deployment, run setup/FX/smoke flows and browser QA before marking the goal complete.

## UI parity redesign (active)

- Goal: make StorePilot feel and behave like `C:\projects\said\management` while keeping StorePilot's spreadsheet schema and financial business logic.
- Reused the management app's dark blue gradient sidebar, active navigation treatment, pale blue dashboard background, blue action buttons, table header/row styles, modal surfaces, and processing-oriented interaction approach.
- Converted Transactions, Payouts, Ad spend, Products, Subscriptions, and Debts into distinct list screens with top-right add actions and modal forms. Existing Apps Script save functions remain the form handlers.
- Dashboard data response now includes the existing payout/ad/product/subscription getters; each list is rendered using escaped values.
- Added dialog open/close, Escape handling, keyboard focus containment, inline empty states, and closing dialogs after successful saves.
- Local verification: `npm test` passed (8 tests); Apps Script and inline browser JavaScript syntax checks passed.
- Remaining: browser QA against the deployed Apps Script UI, check modal behavior visually, and run a user-approved non-production save test if live FX behavior must be exercised end to end. Do not create a test record without explicit approval.
- Added debt register payment actions that open a preselected payment dialog and call the existing `saveStorePilotDebtPayment()` backend. The payment form refreshes the debt balance and transaction ledger after success.
- Refined modal date defaults to local browser date and added browser-history navigation between sidebar views.
- Follow-up verification: `npm test` (8/8 passed), `.gs` syntax, inline client JavaScript syntax, sidebar target and modal target checks, and `git diff --check` passed.
- Added the management-style persistent top bar, Font Awesome sidebar icons, and shared store/month filters that filter each list view. Month handling now normalizes spreadsheet date values on the server and browser.
- Add actions that need a store are disabled with an explanation until a store exists; subscriptions and global debts remain available without a store.
- Latest local checks: `npm test` (8/8), `.gs` and inline client JS syntax, sidebar/dialog wiring, and whitespace checks all passed.
- Latest verification: `npm test` passed (15/15), Apps Script syntax checks passed, `git diff --check` passed, and `clasp push --force` synchronized 24 files at 12:16:48 AM.
- Follow-up verification: `npm test` passed (16/16), live-versus-manual FX helper coverage passed, and `clasp push --force` synchronized 24 files at 12:18:49 AM.
- Added non-destructive rate-audit columns to specialized money sheets and a live-first, cached-fallback FX policy. The fallback is explicitly labeled `cached after live failure`; `npm test` remains 16/16 and `clasp push --force` synchronized 24 files at 12:29:25 AM.
- Made the schema upgrade safe for existing sheets by appending new columns after existing data columns and added `migrateStorePilotSchema()`; verification remains 16/16 and `clasp push --force` synchronized 24 files at 12:30:39 AM.
- Authenticated Apps Script execution of `migrateStorePilotSchema()` completed successfully. A real Web App deployment was created at version 15 with Google-account-only access; the in-app browser could not complete the final UI load because it lacks the required deployment authorization state.
- Applied the persistent store/month filter state to payout, ad, product, subscription, debt, upcoming-obligation, and debt-summary views; overview chart colors now follow the management app's blue palette.
- Offline browser QA using synthetic Sheets responses verified all seven table search/pagination controls, page two navigation, one-result and no-result search states, add-store dialog and mock save, transient completion notice, and no browser console errors.
- Responsive visual check at 390px found and fixed page-level horizontal overflow by allowing the mobile grid/navigation to shrink and wrap; the wide table now scrolls only inside its own panel.
- Offline preview stubs `google.script.run` and disables Chart.js, so it verifies client UI behavior only. Apps Script/Sheets runtime and the real deployed interface still need a separately authorized push and browser pass.
- Added dynamic name-based suggestions for existing suppliers, providers, campaigns, ad accounts, and references. These remain optional suggestions so new values can still be entered. `npm test` passed 16/16 and `clasp push --force` synchronized 24 files at 12:41:22 AM.
- Deployment audit found the clasp-created deployment was a Library deployment, not a Web App; it correctly returned a Google 404 at the `/exec` URL. Created the proper Google-account-only Web App deployment from the Apps Script UI at version 18: https://script.google.com/macros/s/AKfycbyIt1Rdet1fEEIeSY6BJ-KuTIHaERzdgnkZUojNVrn6lixEvHDA4Yw3qDxFrHaKSUj4/exec.
- Authenticated browser QA passed on the real Web App: dashboard data loaded from Sheets, MAD balances and cached rates rendered, store dropdowns displayed names, the purchase form opened with live-rate save placeholder and supplier name suggestions, and no record was submitted.
- Performance pass: reused one `SpreadsheetApp.openById()` handle per Apps Script invocation to avoid reopening the same spreadsheet across dashboard getters. The deferred Chart.js experiment was reverted because it caused the live `google.script.run` dashboard call to time out; the blocking version remains the verified behavior. `npm test` passed 16/16, all `.gs` syntax checks passed, and `clasp push --force` synchronized 24 files at 12:52:02 AM.
- Published the handle-reuse fix as Web App version 21 and verified the live deployment rendered real stores, balances, obligations, and cached exchange rates without the loading timeout.
- Fixed FX provenance propagation: linked ledger entries created from product purchases, payouts, ad spend, and debt payments now preserve the exact saved `rateDate` and `rateSource`; debt-payment ledger rows also use the normalized conversion currency. `npm test` passed 17/17, Apps Script syntax checks and `git diff --check` passed, and `clasp push --force` synchronized 24 files at 12:54:13 AM.
- Published the provenance fix as Web App version 22 at the existing deployment URL. A clean live retry showed a repeatable Google Apps Script `DEADLINE_EXCEEDED` storage error after the UI shell loaded, so the deployment needs one more performance/timeout investigation before the goal can be marked complete. No records were submitted.
- Added bounded resilience for transient dashboard reads: sheet row reads retry once after a short delay, and the browser dashboard retries one failed dashboard RPC automatically. `npm test` passed 17/17, `.gs` syntax checks and `git diff --check` passed, and `clasp push --force` synchronized 24 files at 1:00:15 AM.
- Corrected deployment targeting: the prior `clasp deploy --deploymentId` target was a Library deployment and returned 404. The actual Web App deployment is `AKfycbz72GXlQd4Ya_Y4xRXmzqVDay_73vLyaGyHLyDKl8UkCHazo8LLccm5K-1RN8_j2BC-`; Apps Script UI updated it to version 23, preserving the Web App URL. Final live QA loaded real dashboard values and cached FX rates; no records were submitted.
- Apps Script execution history confirms the current Web App dashboard path is healthy: recent `getStorePilotDashboardData` executions completed in 3.694 s, 3.803 s, 4.893 s, 5.068 s, and 10.947 s; `doGet` executions were under 1 s. The observed cold browser wait includes Apps Script iframe/startup overhead, while the backend is no longer hanging or timing out in the current deployment.
