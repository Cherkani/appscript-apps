# StorePilot Ledger

StorePilot Ledger is a Google Apps Script + Google Sheets finance tracker for Shopify stores. It tracks capital, product costs, Shopify payouts, Facebook ad spend, recurring bills, debts, and CAD/AUD/GBP values converted into MAD.

## Local verification

```bash
npm test
for f in *.gs; do node --check < "$f" || exit 1; done
sed -n '/<script>/,/<\/script>/p' app.html | sed '1d;$d' | node --check
```

## Deploy to a test Google Sheet

1. Create a new blank Google Sheet for testing.
2. Open **Extensions → Apps Script**.
3. Create Apps Script files matching the `.gs` and `.html` files in this folder.
4. Copy `appsscript.json` settings into the Apps Script manifest.
5. Run `createStorePilotSheets()` once and approve the requested permissions.
6. Run `fetchStorePilotExchangeRates()` once to seed CAD/AUD/GBP → MAD rates.
7. Run `createStorePilotFxTrigger()` for the daily free rate refresh.
8. Run `createStorePilotReminderTrigger()` for daily upcoming-bill checks.
9. Optional: run `fillStorePilotDemoData()` in a blank test sheet. It creates five demo Shopify stores with rich sample data.

### One-click Apps Script functions

In the Apps Script editor, choose and run these functions from the function
dropdown:

- `createStorePilotSheets()` creates or repairs the 13 StorePilot tabs and
  headers without deleting unrelated tabs or rows.
- `fillStorePilotDemoData()` fills a blank test spreadsheet with five demo
  Shopify accounts, capital, products, payouts, Facebook ads, subscriptions,
  debts, debt payments, withdrawals, FX rates, and reminders.

The dashboard also exposes this as the **Load demo data** button after the web
app is redeployed. It is protected by the same blank-ledger check.

The demo loader is intentionally protected: it stops if stores or ledger
transactions already exist. Use a separate blank spreadsheet for demo data.
10. Deploy → New deployment → Web app, then open the generated URL.

The public Frankfurter endpoint is used without an API key. Rates are cached in `4_exchange_rates`; manual transaction rates remain supported when an API rate is missing or the bank settlement differs.

## Automatic upload with clasp

The project is already configured for the provided Apps Script project in `.clasp.json`. On a machine where you can authenticate with the Google account that owns the script:

```bash
cd shopify-operations-tracker
clasp login
./upload-to-appscript.sh
```

The upload includes the root `.gs` and `.html` files plus `appsscript.json`. It excludes `src/`, `tests/`, `tasks/`, `.codex/`, and local documentation. The upload command intentionally does not use `--force`; review any remote-change prompt before overwriting files.

## Connected Chrome testing

`.mcp.json` configures Chrome DevTools MCP with `--autoConnect`. With Chrome remote debugging enabled at `chrome://inspect/#remote-debugging`, restart or reconnect the agent session so it can request access to the signed-in testing browser. Keep unrelated tabs closed while connected.

## Safety

Use a test spreadsheet first. `setupStorePilot()` creates the required sheets and named ranges but does not delete unrelated sheets. Do not connect production Shopify or payment data until the test flows are verified.
