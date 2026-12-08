const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadAppsScriptFile(fileName, context = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', fileName), 'utf8');
  vm.runInNewContext(source, context);
  return context;
}

test('dashboard data returns the focused store, sale, payout, expense, and rate payload', () => {
  const context = loadAppsScriptFile('Code.gs');
  const calls = { stores: 0, transactions: 0 };
  const stores = [{ storeId: 'store-a', storeName: 'A' }];
  const transactions = [
    { transactionId: 'sale-tx', storeId: 'store-a', date: '2026-11-02' },
    { transactionId: 'older-tx', storeId: 'store-a', date: '2026-10-02' },
  ];
  const payouts = [
    { payoutId: 'legacy-a' },
    { payoutId: 'legacy-b' },
    { payoutId: 'older', createdAt: '2026-12-08T10:00:00.000Z', payoutDate: '2026-12-08' },
    { payoutId: 'newer', createdAt: '2026-12-08T11:00:00.000Z', payoutDate: '2026-11-01' }
  ];
  const productCatalog = [{ productId: 'product-a' }];
  const payoutAccounts = [{ accountId: 'account-a' }];
  const payoutSchedule = [{ scheduleId: 'sale-a' }];
  const storeExpenses = [{ expenseId: 'expense-a' }];
  const rates = [{ currency: 'GBP' }];
  context.getStorePilotSetupStatus = () => ({ ready: true });
  context.getStorePilotTransactions = () => { calls.transactions += 1; return transactions; };
  context.getStorePilotStores = () => { calls.stores += 1; return stores; };
  context.getStorePilotPayouts = () => payouts;
  context.getStorePilotProductCatalog = () => productCatalog;
  context.getLatestStorePilotRates = () => rates;
  context.getStorePilotPayoutAccounts = () => payoutAccounts;
  context.getStorePilotPayoutSchedule = () => payoutSchedule;
  context.storePilotSheet_ = () => ({ name: 'expenses' });
  context.storePilotObjectsFromSheet_ = () => storeExpenses;
  context.storePilotDateKey_ = value => String(value).slice(0, 10);

  const result = context.getStorePilotDashboardData({ storeId: 'store-a', month: '2026-11' });

  assert.deepEqual(calls, { stores: 1, transactions: 1 });
  assert.equal(result.stores, stores);
  assert.equal(result.payouts, payouts);
  assert.deepEqual(result.payouts.map(row => row.payoutId), ['newer', 'older', 'legacy-b', 'legacy-a']);
  assert.equal(result.productCatalog, productCatalog);
  assert.equal(result.payoutAccounts, payoutAccounts);
  assert.equal(result.payoutSchedule, payoutSchedule);
  assert.equal(result.storeExpenses, storeExpenses);
  assert.equal(result.rates, rates);
  assert.deepEqual(JSON.parse(JSON.stringify(result.availableMonths)), ['2026-11', '2026-10']);
});

test('sheet row reader loads headers and records in one range read', () => {
  const context = loadAppsScriptFile('03_transactions.gs');
  const values = [
    ['transactionId', 'amount'],
    ['tx-1', 42],
    ['', ''],
    ['tx-2', 84],
  ];
  let rangeReads = 0;
  const rows = context.storePilotObjectsFromSheet_({
    getDataRange() {
      rangeReads += 1;
      return { getValues: () => values };
    },
  });

  assert.equal(rangeReads, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(rows)), [
    { transactionId: 'tx-1', amount: 42 },
    { transactionId: 'tx-2', amount: 84 },
  ]);
});

test('setup reuses existing tabs and preserves their records on repeat runs', () => {
  const sheets = new Map();
  const namedRanges = new Map();
  let insertions = 0;
  let listedSheets = 0;
  let setupVersion;

  function makeSheet(name, values = []) {
    const sheet = {
      values,
      getName: () => name,
      getMaxRows: () => 1000,
      setFrozenRows: () => {},
      getRange(row, column, rowCount, columnCount) {
        return {
          setValues(matrix) {
            matrix.forEach((line, rowOffset) => {
              const targetRow = row - 1 + rowOffset;
              sheet.values[targetRow] ||= [];
              line.forEach((value, columnOffset) => { sheet.values[targetRow][column - 1 + columnOffset] = value; });
            });
          },
          setFontWeight: () => {},
        };
      },
    };
    return sheet;
  }

  const existingStoreRecords = [
    ['storeId', 'storeName', 'shopifyDomain'],
    ['store-real-1', 'Real Store', 'real.myshopify.com'],
  ];
  sheets.set('1_stores', makeSheet('1_stores', existingStoreRecords.map(row => row.slice())));
  sheets.set('Notes', makeSheet('Notes', [['personal note']]));
  const spreadsheet = {
    getSheets() { listedSheets += 1; return [...sheets.values()]; },
    getSheetByName(name) { return sheets.get(name) || null; },
    insertSheet(name) { insertions += 1; const sheet = makeSheet(name); sheets.set(name, sheet); return sheet; },
    getRangeByName(name) { return namedRanges.get(name) || null; },
    removeNamedRange(name) { namedRanges.delete(name); },
    setNamedRange(name, range) { namedRanges.set(name, range); },
  };
  const context = loadAppsScriptFile('11_setup.gs', {
    SpreadsheetApp: { getActiveSpreadsheet: () => spreadsheet },
    PropertiesService: { getScriptProperties: () => ({ setProperty: (_key, value) => { setupVersion = value; } }) },
    Math,
  });
  context.storePilotSpreadsheet_ = () => spreadsheet;
  context.storePilotInvalidateDashboardCache_ = () => {};

  const firstRun = context.setupStorePilot();
  const countAfterFirstRun = insertions;
  const secondRun = context.setupStorePilot();

  assert.equal(firstRun.ok, true);
  assert.equal(secondRun.ok, true);
  assert.equal(setupVersion, '1');
  assert.equal(sheets.size, context.STOREPILOT_SHEETS.length + 1);
  assert.equal(insertions, countAfterFirstRun);
  assert.deepEqual(sheets.get('1_stores').values[1], ['store-real-1', 'Real Store', 'real.myshopify.com']);
  assert.deepEqual(sheets.get('Notes').values, [['personal note']]);
  const status = context.getStorePilotSetupStatus();
  assert.equal(status.ready, true);
  assert.equal(listedSheets, 1);
});


test('record appends add a creation column and save a server timestamp', () => {
  const headers = ['recordId'];
  const saved = [];
  const sheet = {
    getLastColumn: () => headers.length,
    getRange: (_row, column) => ({
      getValues: () => [headers.slice()],
      setValue: value => { headers[column - 1] = value; }
    }),
    appendRow: row => saved.push(row)
  };
  const context = loadAppsScriptFile('03_transactions.gs');
  context.storePilotSheet_ = () => sheet;
  context.storePilotInvalidateDashboardCache_ = () => {};
  const before = Date.now();
  context.storePilotAppendObject_('records', {recordId: 'one', createdAt: 'fake-client-time'});
  context.storePilotAppendObject_('records', {recordId: 'two'});
  assert.deepEqual(headers, ['recordId', 'createdAt']);
  saved.forEach(row => {
    assert.match(row[1], /^\d{4}-\d{2}-\d{2}T.*Z$/);
    assert.ok(Date.parse(row[1]) >= before && Date.parse(row[1]) <= Date.now());
  });
});
