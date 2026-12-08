# StorePilot reference UI review

The user supplied 12 inline reference screenshots on 2026-12-08. The screenshot binaries are not available in the project filesystem, so this file records the comparison and implementation decisions; it does not embed or replace the originals. If exact image files are needed in the repository, upload them as file attachments.

## Screen-by-screen comparison

| Reference screen | Current implementation | Match / remaining gap |
| --- | --- | --- |
| Stores | One table combines stores and linked payout accounts, with status, country, currency, delay, and masked IBAN. | Layout and data are aligned. Add-store supports Open/Closed. Search and country filtering are implemented; the screenshot's row overflow menu is not needed for the current actions. |
| Add store | Store name and initial status only. | Aligned with the screenshot and the requested minimal store setup. |
| Products | Store selector and catalog table show SKU, USD price, units sold, sales, payout status. | Add-product modal uses the selected store and asks only for product name, optional SKU, and USD price. Search and payout-status filters are implemented. |
| Add product | Name, optional SKU, USD sale price. | Aligned with the screenshot. |
| Reports | Date and store filters, sales/expense/payout summaries, sales trend, payout currency chart, recent transactions, expense list, CSV export, and print-to-PDF. | Main structure now follows the reference. Shopify transaction IDs and real FX conversion of all expense rows are not available without a Shopify integration and recorded conversion rates. |
| Settings | Exchange-rate table and spreadsheet setup tools. | The reference's notification preferences and privacy settings are intentionally omitted because they are not backed by this app's current notification or credential model. Payout delay is configured on each linked account, as requested. |
| Orders | Manually recorded sale events with product, store, USD amount, sale date, due date, and status. | Preserves the requested sale-event workflow. The Shopify order IDs, line items, and order-detail view in the image are not backed by a Shopify integration in this app. |
| Payouts | Expected sale payouts, status confirmation, direct or sale-based payout entry, and history. | Core workflow is present. The mockup's richer account summary and country filters remain visual refinements; app data is manual sale events rather than Shopify-imported orders. |

## Design direction

Keep the shared navy sidebar, white content surface, teal primary action, compact table rows, and consistent modal frame. Keep forms limited to fields needed for the operation. Do not add fake Shopify order data or demo-only columns to live screens.


## Follow-up review after workflow changes

- Stores: status is a compact Open/Closed control. Add input, Add expense, and View details remain visible in a dedicated Actions column. Link account now preselects its store.
- Products: latest user requirements supersede the reference's SKU and USD fields. The form has Name and Price, with currency inherited from the store.
- Orders: latest requirements use a store-first Products/Amount form, zero quantities, plus/minus buttons, and automatic totals.
- Settings: a single heading groups live rates and sheet structure controls.
- Remaining visual gaps: payout queue/history tabs, richer payout account summary, and order detail layout differ from the screenshots. No claim of pixel-identical output or live verification of these local changes.
