var STOREPILOT_SHEETS = [
  { name: '1_stores', headers: ['storeId', 'storeName', 'shopifyDomain', 'defaultCurrency', 'timezone', 'reminderLeadDays', 'lowBalanceThreshold', 'active', 'storeStatus'] },
  { name: '2_capital', headers: ['capitalId', 'storeId', 'date', 'amount', 'currency', 'rateToMad', 'madAmount', 'rateSource', 'note'] },
  { name: '3_transactions', headers: ['transactionId', 'storeId', 'date', 'type', 'category', 'direction', 'amount', 'currency', 'rateToMad', 'estimatedMadAmount', 'actualMadAmount', 'fxAdjustmentMad', 'madAmount', 'rateDate', 'rateSource', 'reference', 'note'] },
  { name: '4_exchange_rates', headers: ['rateId', 'rateDate', 'baseCurrency', 'quoteCurrency', 'rate', 'source', 'retrievedAt', 'status'] },
  { name: '5_products', headers: ['itemId', 'storeId', 'purchaseDate', 'sku', 'productName', 'variant', 'supplier', 'quantity', 'unitPrice', 'totalPrice', 'currency', 'rateToMad', 'madAmount', 'note', 'rateDate', 'rateSource'] },
  { name: '6_payouts', headers: ['payoutId', 'storeId', 'payoutDate', 'grossAmount', 'fees', 'adjustments', 'netAmount', 'currency', 'rateToMad', 'madAmount', 'status', 'reference', 'note', 'rateDate', 'rateSource', 'accountId', 'sourceMode', 'sourceUsdAmount', 'sourceUsdRateToMad', 'sourceScheduleIds', 'sourceProducts'] },
  { name: '7_ad_spend', headers: ['adSpendId', 'storeId', 'date', 'campaignName', 'adAccount', 'amount', 'currency', 'rateToMad', 'madAmount', 'objective', 'note', 'rateDate', 'rateSource'] },
  { name: '8_subscriptions', headers: ['subscriptionId', 'storeId', 'name', 'provider', 'scope', 'amount', 'currency', 'rateToMad', 'madAmount', 'frequency', 'nextBillingDate', 'reminderLeadDays', 'status', 'note', 'rateDate', 'rateSource'] },
  { name: '9_debts', headers: ['debtId', 'debtType', 'storeId', 'personEntity', 'direction', 'originalAmount', 'currency', 'rateToMad', 'madAmount', 'startDate', 'dueDate', 'paidMadAmount', 'remainingMadAmount', 'status', 'note', 'rateDate', 'rateSource'] },
  { name: '10_debt_payments', headers: ['paymentId', 'debtId', 'paymentDate', 'amount', 'currency', 'rateToMad', 'madAmount', 'note', 'rateDate', 'rateSource'] },
  { name: '11_categories', headers: ['categoryId', 'name', 'kind', 'active'] },
  { name: '12_reminders', headers: ['reminderId', 'subscriptionId', 'dueDate', 'sentAt', 'status'] },
  { name: '13_audit_log', headers: ['auditId', 'createdAt', 'action', 'entityType', 'entityId', 'details'] },
  { name: '14_payout_accounts', headers: ['accountId', 'storeId', 'accountName', 'country', 'iban', 'durationDays', 'email', 'active'] },
  { name: '15_payout_schedule', headers: ['scheduleId', 'storeId', 'accountId', 'saleDate', 'productName', 'amountUsd', 'expectedDate', 'status', 'createdAt', 'storeStatusConfirmed', 'productId', 'quantity', 'unitPriceUsd', 'sourceAmount', 'currency', 'lineItems'] },
  { name: '16_store_expenses', headers: ['expenseId', 'storeId', 'date', 'category', 'amountUsd', 'frequency', 'description'] },
  { name: '17_product_catalog', headers: ['productId', 'storeId', 'productName', 'sku', 'salePriceUsd', 'active', 'createdAt', 'salePrice', 'currency'] }
];

STOREPILOT_SHEETS.forEach(function(definition) {
  if (definition.headers.indexOf('createdAt') === -1) definition.headers.push('createdAt');
});

function setupStorePilot() {
  var ss = storePilotSpreadsheet_();
  STOREPILOT_SHEETS.forEach(function(definition) {
    var sheet = ss.getSheetByName(definition.name) || ss.insertSheet(definition.name);
    var lastColumn = typeof sheet.getLastColumn === 'function' ? sheet.getLastColumn() : 0;
    var headers = lastColumn ? sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(String) : [];
    var missing = definition.headers.filter(function(header) { return headers.indexOf(header) === -1; });
    if (missing.length) sheet.getRange(1, headers.length + 1, 1, missing.length).setValues([missing]);
    sheet.getRange(1, 1, 1, headers.length + missing.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    var rangeName = 'STOREPILOT_' + definition.name.toUpperCase().replace(/[^A-Z0-9]/g, '_');
    var existing = ss.getRangeByName(rangeName);
    if (existing) ss.removeNamedRange(rangeName);
    ss.setNamedRange(rangeName, sheet.getRange(1, 1, Math.max(sheet.getMaxRows(), 1000), definition.headers.length));
  });

  var settings = PropertiesService.getScriptProperties();
  settings.setProperty('STOREPILOT_SETUP_VERSION', '1');
  storePilotInvalidateDashboardCache_();
  return { ok: true, sheets: STOREPILOT_SHEETS.map(function(item) { return item.name; }) };
}

/**
 * Public one-click entry point for creating the StorePilot tabs.
 *
 * This is intentionally non-destructive: existing tabs are reused, headers
 * are refreshed, and unrelated tabs are left untouched.
 */
function createStorePilotSheets() {
  return setupStorePilot();
}

/**
 * Adds newly introduced columns without rewriting or shifting existing data.
 * Use this when upgrading an existing tracker after a schema change.
 */
function migrateStorePilotSchema() {
  var ss = storePilotSpreadsheet_();
  var migrated = [];
  STOREPILOT_SHEETS.forEach(function(definition) {
    var sheet = ss.getSheetByName(definition.name);
    if (!sheet) return;
    var lastColumn = Math.max(sheet.getLastColumn(), 1);
    var existingHeaders = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(String);
    var missing = definition.headers.filter(function(header) { return existingHeaders.indexOf(header) === -1; });
    if (!missing.length) return;
    var startColumn = lastColumn + 1;
    sheet.getRange(1, startColumn, 1, missing.length).setValues([missing]).setFontWeight('bold');
    migrated.push({ sheet: definition.name, columns: missing });
  });
  storePilotInvalidateDashboardCache_();
  return { ok: true, migrated: migrated };
}

function getStorePilotSetupStatus() {
  var ss = storePilotSpreadsheet_();
  var availableNames = {};
  ss.getSheets().forEach(function(sheet) { availableNames[sheet.getName()] = true; });
  var existing = STOREPILOT_SHEETS.filter(function(definition) {
    return !!availableNames[definition.name];
  }).map(function(definition) { return definition.name; });
  return { ready: existing.length === STOREPILOT_SHEETS.length, existingSheets: existing, totalSheets: STOREPILOT_SHEETS.length };
}
