# StorePilot Ledger — Implementation Checklist

## Phase 1: Foundation

- [x] Create Apps Script web-app shell and shared navigation.
- [x] Create Midnight Ledger design tokens and responsive layout.
- [x] Create spreadsheet setup/reset functions and named ranges.
- [x] Add store settings and selected-store state.
- [x] Add currency validation for CAD, AUD, GBP, and MAD reporting.
- [x] Add exchange-rate storage with source, timestamp, and direction.
- [x] Add free daily FX fetch, cached fallback, and manual actual-settlement override.

## Phase 2: Money tracking

- [x] Add initial capital and capital-injection flow.
- [x] Add unified transaction ledger.
- [x] Add product purchase tracking.
- [x] Add Shopify payout tracking and reconciliation status.
- [x] Add Facebook ad-spend tracking.
- [x] Add monthly cash and profit calculations.

## Checkpoint: Money tracking

- [x] Capital, inflows, outflows, available cash, and estimated profit are distinct.
- [x] Original currency and converted MAD amount are visible on every record.
- [x] Historical conversion values remain stable after later rate changes.

## Phase 3: Obligations

- [x] Add subscriptions and recurring bills.
- [x] Add upcoming-bill dashboard list.
- [x] Add optional Apps Script email reminders.
- [x] Add Shopify/store debt records.
- [x] Add global/personal debt records.
- [x] Add debt-payment history and remaining balances.

## Phase 4: Dashboard

- [x] Add store, month, and currency filters.
- [x] Add KPI strip.
- [x] Add cash runway graph.
- [x] Add inflow-versus-outflow graph.
- [x] Add expense composition graph.
- [x] Add payout timeline graph.
- [x] Add currency exposure and MAD conversion graphs.
- [x] Add Facebook ads graph.
- [x] Add recurring-bills calendar.
- [x] Add debt progress visualizations.

## Phase 5: Quality

- [x] Add validation and duplicate-reference warnings.
- [x] Add empty, loading, success, and error states.
- [ ] Verify keyboard and mobile behavior.
- [ ] Add smoke-test data and end-to-end manual checks.
- [x] Review calculations against hand-calculated examples.
- [x] Decide whether Shopify and Meta API imports are justified.
