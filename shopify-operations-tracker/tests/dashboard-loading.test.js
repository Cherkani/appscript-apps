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

test('dashboard data reuses stores, transactions, and subscriptions already read', () => {
  const context = loadAppsScriptFile('Code.gs');
  const calls = { stores: 0, transactions: 0, subscriptions: 0 };
  const stores = [{ storeId: 'store-a', storeName: 'A' }];
  const transactions = [
    { transactionId: 'demo-tx', storeId: 'store-a', date: '2026-11-02', madAmount: 10 },
    { transactionId: 'user-tx', storeId: 'store-a', date: '2026-10-02', madAmount: 20 },
    { transactionId: 'other-store', storeId: 'store-b', date: '2026-11-03', madAmount: 30 },
  ];
  const subscriptions = [{ subscriptionId: 'sub-a' }];
  let demoStatusArgs;
  let upcomingBillsArg;
  context.getStorePilotSetupStatus = () => ({ ready: true });
  context.getStorePilotTransactions = () => { calls.transactions += 1; return transactions; };
  context.getStorePilotStores = () => { calls.stores += 1; return stores; };
  context.getStorePilotSubscriptions = () => { calls.subscriptions += 1; return subscriptions; };
  context.getStorePilotDemoDataStatus = (...args) => { demoStatusArgs = args; return { hasDemoData: true }; };
  context.getStorePilotPayouts = () => [];
  context.getStorePilotAdSpend = () => [];
  context.getStorePilotProducts = () => [];
  context.getLatestStorePilotRates = () => [];
  context.getStorePilotUpcomingBills = rows => { upcomingBillsArg = rows; return []; };
  context.getStorePilotDebts = () => [];
  context.storePilotDateKey_ = value => String(value).slice(0, 10);
  context.storePilotCalculateBalances_ = rows => ({ rowCount: rows.length });
  context.getStorePilotDashboardAggregates = rows => ({ rowCount: rows.length });

  const result = context.getStorePilotDashboardData({ storeId: 'store-a', month: '2026-11' });

  assert.deepEqual(calls, { stores: 1, transactions: 1, subscriptions: 1 });
  assert.equal(demoStatusArgs[0], stores);
  assert.equal(demoStatusArgs[1], transactions);
  assert.equal(upcomingBillsArg, subscriptions);
  assert.equal(result.stores, stores);
  assert.deepEqual(JSON.parse(JSON.stringify(result.transactions)), [transactions[0]]);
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
