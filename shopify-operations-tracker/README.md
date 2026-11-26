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
5. Run `setupStorePilot()` once and approve the requested permissions.
6. Run `fetchStorePilotExchangeRates()` once to seed CAD/AUD/GBP → MAD rates.
7. Run `createStorePilotFxTrigger()` for the daily free rate refresh.
8. Run `createStorePilotReminderTrigger()` for daily upcoming-bill checks.
9. Optional: run `seedStorePilotSmokeData()` in a test sheet.
10. Deploy → New deployment → Web app, then open the generated URL.

The public Frankfurter endpoint is used without an API key. Rates are cached in `4_exchange_rates`; manual transaction rates remain supported when an API rate is missing or the bank settlement differs.

## Safety

Use a test spreadsheet first. `setupStorePilot()` creates the required sheets and named ranges but does not delete unrelated sheets. Do not connect production Shopify or payment data until the test flows are verified.
