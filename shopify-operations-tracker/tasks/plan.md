# Shopify Operations Tracker — Product and Implementation Plan

## 1. Product vision

Build a focused Shopify business-finance tracker for one or more stores. It should answer four questions quickly:

1. How much money did I start with?
2. Where did the money go — products, Facebook ads, Shopify subscriptions, apps, fees, and other expenses?
3. How much money came back through Shopify payouts, and when?
4. What is my real position after converting everything into Moroccan dirhams (MAD), including debts and upcoming recurring payments?

The product should be inspired by the existing `lifeflow` and `management` projects, but have its own identity: a calm, finance-first “control room” rather than a generic spreadsheet dashboard.

Proposed product name: **StorePilot Ledger**.

## 2. Recommended foundation

Use the same low-friction platform as the existing projects for the first version:

- Google Apps Script for server-side logic and web-app routing.
- Google Sheets as the database and import/export layer.
- HTML, CSS, and vanilla JavaScript for the interface.
- Chart.js for analytics charts. Use one chart library consistently rather than mixing libraries.
- Google Apps Script time-driven triggers for payment reminders.
- Optional Shopify Admin API integration later, after the manual workflow is reliable.

This keeps the project easy to deploy and inspect while avoiding an early dependency on a separate server, database, or hosting platform.

## 3. Scope

### In scope for version 1

- Store/account setup with store name and Shopify store identifier.
- Initial capital/investment tracking.
- Product or item entries with quantity, unit price, currency, and purchase date.
- Expense tracking for products, Facebook ads, Shopify fees, apps, subscriptions, shipping, refunds, and custom categories.
- Shopify payout tracking with payout date, amount, original currency, fees, and status.
- Facebook ads tracking with date, campaign/ad name, amount, currency, and optional notes.
- Recurring billing and subscription reminders.
- Personal/global debts and Shopify-related debts kept separate.
- CAD, AUD, and GBP as supported operating currencies.
- MAD as the reporting/withdrawal currency.
- Exchange-rate recording per transaction, including rate date and source.
- Dashboard with financial KPIs, trends, breakdowns, payout calendar, and upcoming bills.
- Manual data entry, editing, filtering, and CSV/Sheet-friendly data storage.

### Explicitly out of scope for the first release

- Automatic Shopify order synchronization.
- Automatic Facebook Ads API synchronization.
- Banking/open-finance synchronization.
- Tax filing or accounting compliance claims.
- Multi-user permissions and enterprise authentication.
- Automatic exchange-rate trading or payment execution.

These can be added only after the manual ledger is stable and the data model has been validated.

## 4. Accounting model

The most important design decision is to keep different concepts separate.

### Core balances

- **Initial capital:** money invested into the store at the beginning.
- **Cash movement:** money paid out or received.
- **Operating expense:** money spent to operate the store.
- **Revenue/payout:** money received from Shopify or another source.
- **Profit estimate:** revenue minus operating costs, fees, ads, product costs, and other recorded expenses.
- **Available tracked cash:** initial capital plus recorded inflows minus recorded outflows.
- **Outstanding debt:** money owed to or by people/entities, separate from cash already paid.

The dashboard must label these separately. It must never present initial capital as profit.

### Transaction rule

Every financial event should have:

- Original amount.
- Original currency: CAD, AUD, or GBP.
- Exchange rate to MAD.
- Converted MAD amount.
- Rate date/time.
- Rate source: automatic, manual, or imported.
- Store/account.
- Category and transaction type.
- Optional reference number, note, attachment URL, or campaign/order identifier.

The original amount must never be overwritten when a conversion rate changes. Historical transactions retain the rate used at the time of entry, while the app may show a separate “current-rate estimate.”

## 5. Main modules

### A. Stores and settings

Allow the user to create and select stores.

Fields:

- Store ID.
- Store name.
- Shopify domain or identifier.
- Default reporting currency: MAD.
- Supported currencies: CAD, AUD, GBP.
- Default timezone.
- Reminder preferences.
- Low-balance warning threshold.

### B. Capital and funding

Record initial investment and later capital injections.

Fields:

- Capital entry ID.
- Store.
- Date.
- Amount.
- Currency.
- Converted MAD amount.
- Source/person.
- Note.

The UI should show the initial amount prominently, but also support additional capital entries instead of assuming there is only one deposit forever.

### C. Products and inventory purchases

Track items bought for the store.

Fields:

- Item ID/SKU.
- Product name.
- Variant.
- Supplier.
- Quantity.
- Unit price.
- Total price.
- Currency.
- Purchase date.
- Store.
- Optional Shopify product ID.
- Notes.

The first release can track purchases financially without attempting full warehouse inventory management. Inventory quantity can be added later if needed.

### D. Shopify payouts

Record money received from Shopify.

Fields:

- Payout ID.
- Payout date.
- Store.
- Gross payout.
- Shopify fees.
- Refunds/adjustments.
- Net payout.
- Currency.
- Converted MAD amount.
- Payout status: expected, received, delayed, reconciled.
- Reference/statement link.
- Notes.

Provide a monthly payout calendar and an expected-versus-received view.

### E. Facebook ads

Track advertising spend independently from other expenses.

Fields:

- Ad spend ID.
- Date.
- Store.
- Campaign name.
- Ad account name/ID.
- Amount.
- Currency.
- Converted MAD amount.
- Objective or channel.
- Optional impressions, clicks, orders, and revenue.
- Notes.

Dashboard metrics:

- Total ad spend.
- Spend by month.
- Spend by campaign.
- Revenue versus ad spend when revenue data is available.
- Basic ROAS estimate when both spend and attributed revenue exist.

### F. Subscriptions and recurring bills

Track Shopify plan, Shopify apps, domains, email tools, software, and other recurring payments.

Fields:

- Subscription ID.
- Name.
- Provider.
- Store or global scope.
- Amount.
- Currency.
- Billing frequency: monthly, yearly, weekly, custom.
- Next billing date.
- Reminder lead time.
- Active/paused/cancelled status.
- Payment method note.
- Converted MAD estimate.

Reminder behavior:

- Show upcoming bills on the dashboard.
- Show an in-app warning at the configured lead time.
- Optionally send an email reminder via Apps Script.
- Mark a bill as paid and automatically calculate the next due date.

### G. Debts

Use two explicit debt types:

1. **Shopify/store debt:** debt related to the store, such as supplier credit, borrowed ad money, Shopify-related fees owed, or money owed by the business.
2. **Global/personal debt:** debt involving people or obligations outside a specific Shopify store.

Fields:

- Debt ID.
- Debt type.
- Person/entity.
- Store, when applicable.
- Direction: I owe / owed to me.
- Original amount.
- Currency.
- Start date.
- Due date.
- Paid amount.
- Remaining balance.
- Status: open, partially paid, settled, overdue.
- Notes and payment history.

Debt payments should be separate child transactions so the original obligation and later payments remain auditable.

### H. Exchange rates

Supported operating currencies:

- CAD — Canadian dollar.
- AUD — Australian dollar.
- GBP — British pound sterling.

Reporting/withdrawal currency:

- MAD — Moroccan dirham.

Recommended mechanism:

- Default free source: Frankfurter's public API, which currently requires no API key and exposes reference rates and historical rates.
- Use a daily Apps Script trigger to fetch only the needed pairs: CAD/MAD, AUD/MAD, and GBP/MAD.
- Store both direction and convention explicitly, for example `1 CAD = 6.85 MAD`.
- Cache the daily rate in a `4_exchange_rates` sheet so normal dashboard usage does not repeatedly call the API.
- Allow transaction-level override for bank payout rates and real withdrawal rates.
- Allow an optional actual MAD settlement amount so the difference from the reference conversion is recorded as an FX/bank adjustment.

### Free automatic conversion workflow

1. A scheduled Apps Script function runs once per day.
2. It requests the latest CAD, AUD, and GBP rates against MAD from Frankfurter.
3. It saves the rate, rate date, retrieval timestamp, source, and status in `4_exchange_rates`.
4. When the user records a withdrawal or expense, the app finds the rate for that transaction date.
5. If a rate exists, it calculates `amount × rate = MAD amount` automatically.
6. If the bank's actual MAD result is different, the user can enter the final settlement amount and the app stores the difference as an FX/bank-fee adjustment.
7. If the API is unavailable, the app uses the most recent cached rate and labels it `cached`, or asks for a manual rate if no cached rate exists.

Example:

```text
Withdrawal: 100 CAD
Recorded rate: 1 CAD = 6.85 MAD
Automatic MAD value: 685 MAD
Actual bank value: 676 MAD
Difference: 9 MAD FX/bank adjustment
```

This is free for normal personal use because it uses a no-key public endpoint, a once-daily scheduled fetch, and local caching. It is not a live bank conversion: the bank or payment provider remains the authority for the final MAD amount. Frankfurter documents that its rates are reference/mid rates, can be cached, have no published daily or monthly quota, and do not provide an uptime SLA; therefore the app must keep the cached/manual fallback. [Frankfurter API documentation](https://frankfurter.dev/)

The app should show the source and timestamp beside converted totals. It should not silently pretend an estimate is the final bank settlement amount.

## 6. Dashboard design

### Visual direction

Unique style: **Midnight Ledger**.

- Deep ink/navy workspace background.
- Warm off-white content surfaces.
- One accent per currency: CAD teal, AUD amber, GBP violet, MAD coral.
- Strong numeric typography for balances.
- Small “ledger rows” and timeline markers instead of a wall of generic cards.
- Currency chips and conversion badges always visible.
- Use subtle transitions for filter changes and chart updates, but avoid decorative motion.

### Dashboard header

- Selected store.
- Selected reporting month.
- Reporting currency: MAD.
- Current exchange-rate timestamp.
- Quick action buttons: Add expense, Add payout, Add bill, Add debt.

### KPI strip

- Initial capital.
- Total recorded inflow.
- Total recorded outflow.
- Available tracked cash.
- Estimated profit.
- Outstanding debt.
- Upcoming bills in the next 30 days.

### Recommended graphs

1. **Cash runway line:** available tracked cash by day/month.
2. **Inflow versus outflow columns:** payouts, capital, expenses, ads, bills, and debt payments.
3. **Expense composition donut:** products, Facebook ads, Shopify/app fees, subscriptions, shipping, other.
4. **Payout timeline:** expected and received payouts by date.
5. **Currency exposure chart:** CAD, AUD, GBP converted into MAD.
6. **MAD conversion trend:** total value under the recorded historical rates.
7. **Facebook ads trend:** monthly spend and optional attributed revenue.
8. **Recurring bills calendar:** due dates and amounts.
9. **Debt progress bars:** remaining balance for Shopify and global debts.
10. **Store comparison:** only when more than one store exists.

### Dashboard safety labels

Every converted number should show one of:

- `Exact recorded rate`.
- `Manual rate`.
- `Current-rate estimate`.
- `Missing rate`.

## 7. Proposed Google Sheets data model

Use numbered sheets like the existing projects, but keep names semantic and stable.

| Sheet | Purpose |
|---|---|
| `1_stores` | Store/account configuration |
| `2_capital` | Initial capital and later injections |
| `3_transactions` | Unified cash ledger for inflows/outflows |
| `4_exchange_rates` | CAD/AUD/GBP to MAD rates and source metadata |
| `5_products` | Product/item purchase records |
| `6_payouts` | Shopify payouts |
| `7_ad_spend` | Facebook advertising spend |
| `8_subscriptions` | Recurring bills and next due dates |
| `9_debts` | Debt headers and balances |
| `10_debt_payments` | Payments against debts |
| `11_categories` | Expense and income categories |
| `12_reminders` | Generated reminder state and history |
| `13_audit_log` | Important edits and recalculation events |

The unified transaction ledger is the reporting backbone. Specialized sheets keep domain-specific fields, while calculated ledger rows make dashboard totals consistent.

## 8. Suggested application structure

```text
shopify-operations-tracker/
├── Code.gs                 # Web entry point and shared server utilities
├── 01_stores.gs            # Store settings and selectors
├── 02_capital.gs           # Initial capital
├── 03_transactions.gs      # Unified ledger
├── 04_exchange_rates.gs    # FX rates and MAD conversion
├── 05_products.gs          # Product purchases
├── 06_payouts.gs           # Shopify payouts
├── 07_ads.gs               # Facebook ads
├── 08_subscriptions.gs     # Recurring bills and reminders
├── 09_debts.gs             # Shopify/global debt
├── 10_dashboard.gs         # Aggregations and chart datasets
├── 11_setup.gs             # Sheets, headers, named ranges
├── index.html              # App shell
├── head.html               # Shared libraries and metadata
├── styles.html             # Midnight Ledger design system
├── app.html                # Shared client state and navigation
├── dashboard.html          # Dashboard surface
├── transactions.html       # Ledger view
├── payouts.html            # Payout view
├── ads.html                # Facebook ads view
├── subscriptions.html      # Recurring bills view
├── debts.html              # Debt view
└── tasks/
    ├── plan.md
    └── todo.md
```

## 9. Capability build order

```text
stores/settings
    ↓
sheet setup + exchange rates
    ↓
capital + unified transactions
    ↓
payouts / products / ads / subscriptions / debts
    ↓
dashboard aggregations
    ↓
reminders + audit trail
    ↓
optional Shopify and advertising API imports
```

Do not start with the dashboard. The dashboard is only trustworthy after the ledger, currency rules, and transaction categories are stable.

## 10. Ordered implementation tasks

### Phase 1 — Foundation

1. Create the Apps Script shell, shared layout, navigation, and Midnight Ledger tokens.
2. Create all sheets, headers, named ranges, setup/reset function, and sample data.
3. Implement store selection and settings.
4. Implement currency validation and transaction-level MAD conversion.
5. Add the free daily FX-rate trigger, cached-rate fallback, source label, and manual actual-settlement override.

### Phase 2 — Money tracking

6. Implement initial capital and capital-injection flow.
7. Implement the unified transaction ledger with income/expense types.
8. Implement product purchase entry and expense categorization.
9. Implement Shopify payout entry and reconciliation status.
10. Implement Facebook ad-spend entry and monthly grouping.

### Checkpoint: money tracking

- A user can create a store.
- A user can enter capital in CAD, AUD, or GBP.
- A user can enter expenses and payouts.
- Each record displays its original currency and MAD conversion.
- Available tracked cash is reproducible from ledger entries.

### Phase 3 — Obligations

11. Implement recurring subscriptions and next billing dates.
12. Implement in-app upcoming-bill reminders.
13. Implement optional email reminders with Apps Script triggers.
14. Implement Shopify/store debts and global debts.
15. Implement debt payments and remaining balances.

### Phase 4 — Dashboard and reporting

16. Implement server-side dashboard aggregation functions.
17. Implement KPI strip and date/store/currency filters.
18. Implement cash, payout, expense, ads, currency, bills, and debt charts.
19. Add export-friendly ledger views and monthly summaries.

### Phase 5 — Quality and optional integrations

20. Add validation, duplicate-reference warnings, and audit log entries.
21. Add responsive/mobile layouts, keyboard access, empty states, and error states.
22. Add smoke-test data and test the main flows end to end.
23. Only then evaluate Shopify Admin API and Meta Ads API imports.

## 11. Acceptance criteria for version 1

- The user can define a store and configure CAD, AUD, GBP, and MAD behavior.
- The user can record initial capital and see it separately from profit.
- The user can record products, ads, payouts, subscriptions, and custom expenses.
- The user can record Shopify-related debts and global/personal debts independently.
- Every financial entry retains original currency, conversion rate, rate date, and MAD value.
- The app calculates tracked cash, estimated profit, outstanding debt, and upcoming bills.
- The dashboard includes at least six useful graphs and monthly filters.
- The app shows upcoming recurring payments and allows them to be marked paid.
- Historical records remain stable when later exchange rates change.
- Missing or estimated rates are clearly labeled.
- The interface works on desktop and mobile widths.
- Setup and smoke-test functions can recreate a clean demo spreadsheet.

## 12. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Mixing cash, capital, revenue, and profit | High | Separate transaction types and dashboard KPIs |
| Exchange-rate ambiguity | High | Store rate, source, timestamp, direction, and original amount |
| Shopify payout fees/refunds omitted | High | Model gross payout, fees, adjustments, and net payout separately |
| Recurring bills forgotten | Medium | Next-due-date field, reminder lead time, and trigger-based reminders |
| Debt counted twice | High | Keep debt headers separate from debt-payment transactions |
| Dashboard becomes slow with many rows | Medium | Aggregate server-side and read bounded named ranges |
| External API changes or rate limits | Medium | Make APIs optional; preserve manual import and entry paths |
| Accidental destructive reset | High | Add confirmation, backup/export step, and separate demo reset function |
| Mobile tables become unusable | Medium | Use responsive ledger rows and detail drawers instead of wide tables |

## 13. Open decisions before implementation

- Should the app support one store initially or multiple stores from day one?
- Should the free Frankfurter reference rate be the default, with manual bank settlement override?
- Should payouts be entered gross with fees, or only as net amounts initially?
- Should the first version send email reminders, or only show in-app reminders?
- Should “global debt” include personal household debts, or only business debts not tied to a store?
- Do product entries need inventory quantity now, or only purchase-cost tracking?
- Which timezone should determine payout dates, recurring billing dates, and reminders?
- Should Shopify and Meta integrations be planned as import-only, or also support write actions later?

## 14. Recommended first release

Start with one store, manual entry, historical exchange rates, and a strong ledger. Ship these flows first:

1. Configure store and currencies.
2. Enter initial capital.
3. Enter expenses/products/ads.
4. Enter Shopify payouts.
5. See available cash and estimated profit in MAD.
6. Add recurring bills and debts.
7. Review dashboard graphs and reminders.

This gives a reliable financial control center before adding fragile external API synchronization.
