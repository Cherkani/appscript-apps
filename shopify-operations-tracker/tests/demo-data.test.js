const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadDemoTools(rows) {
  const context = { Error, String, Math, Number, Array, Object };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '12_smoke.gs'), 'utf8'), context);
  const sheets = Object.fromEntries(Object.keys(rows).map(name => [name, {
    name,
    getLastRow: () => rows[name].length + 1,
    deleteRow: rowNumber => rows[name].splice(rowNumber - 2, 1),
  }]));
  context.storePilotSheet_ = name => sheets[name];
  context.storePilotInvalidateDashboardCache_ = () => {};
  context.storePilotObjectsFromSheet_ = sheet => rows[sheet.name].map(row => ({ ...row }));
  context.getStorePilotSetupStatus = () => ({ ready: true });
  context.getStorePilotStores = () => rows['1_stores'].map(row => ({ ...row }));
  context.getStorePilotTransactions = () => rows['3_transactions'].map(row => ({ ...row }));
  context.getStorePilotSubscriptions = () => rows['8_subscriptions'].map(row => ({ ...row }));
  return context;
}

function sampleRows() {
  return {
    '1_stores': [
      { storeId: 'demo-store-empty', storeName: 'Demo Empty Store', shopifyDomain: 'demo-empty.myshopify.com' },
      { storeId: 'demo-store-used', storeName: 'Demo Used Store', shopifyDomain: 'demo-used.myshopify.com' },
      { storeId: 'real-store', storeName: 'Real Store', shopifyDomain: 'real.myshopify.com' },
    ],
    '2_capital': [{ capitalId: 'demo-capital-0', storeId: 'demo-store-empty' }, { capitalId: 'capital-user', storeId: 'real-store' }],
    '3_transactions': [
      { transactionId: 'demo-seed-empty', storeId: 'demo-store-empty' },
      { transactionId: 'demo-seed-used', storeId: 'demo-store-used' },
      { transactionId: 'tx-user', storeId: 'demo-store-used' },
    ],
    '4_exchange_rates': [{ rateId: 'demo-rate-0' }, { rateId: 'rate-user' }],
    '5_products': [{ itemId: 'demo-item-0', storeId: 'demo-store-empty' }, { itemId: 'item-user', storeId: 'demo-store-used' }],
    '6_payouts': [{ payoutId: 'demo-payout-0', storeId: 'demo-store-empty' }, { payoutId: 'payout-user', storeId: 'real-store' }],
    '7_ad_spend': [{ adSpendId: 'demo-ad-0', storeId: 'demo-store-empty' }, { adSpendId: 'ad-user', storeId: 'real-store' }],
    '8_subscriptions': [{ subscriptionId: 'demo-sub-0', storeId: 'demo-store-empty' }, { subscriptionId: 'sub-user', storeId: 'demo-store-used' }],
    '9_debts': [{ debtId: 'demo-debt-0', storeId: 'demo-store-empty' }, { debtId: 'debt-user', storeId: 'real-store' }],
    '10_debt_payments': [{ paymentId: 'demo-payment-0' }, { paymentId: 'payment-user' }],
    '12_reminders': [{ reminderId: 'demo-reminder', subscriptionId: 'demo-sub-0' }, { reminderId: 'user-reminder', subscriptionId: 'sub-user' }],
  };
}

test('demo cleanup removes tagged seed rows and preserves user records', () => {
  const rows = sampleRows();
  const demoTools = loadDemoTools(rows);

  const result = demoTools.eraseStorePilotDemoData();

  assert.equal(result.demoData.hasDemoData, false);
  assert.equal(result.demoData.hasDemoStores, true);
  assert.equal(result.retainedDemoStores, 1);
  assert.equal(rows['1_stores'].some(row => row.storeId === 'demo-store-empty'), false);
  assert.equal(rows['1_stores'].some(row => row.storeId === 'demo-store-used'), true);
  assert.equal(rows['3_transactions'].length, 1);
  assert.equal(rows['3_transactions'][0].transactionId, 'tx-user');
  assert.equal(rows['5_products'][0].itemId, 'item-user');
  assert.equal(rows['12_reminders'][0].reminderId, 'user-reminder');
  const seedKeys = ['capitalId', 'transactionId', 'rateId', 'itemId', 'payoutId', 'adSpendId', 'subscriptionId', 'debtId', 'paymentId', 'reminderId'];
  assert.equal(Object.values(rows).flat().some(row => seedKeys.some(key => String(row[key] || '').startsWith('demo-'))), false);
});

test('demo status detects only seed-tagged rows', () => {
  const rows = sampleRows();
  const demoTools = loadDemoTools(rows);

  assert.equal(demoTools.getStorePilotDemoDataStatus().hasDemoData, true);
  assert.ok(demoTools.getStorePilotDemoDataStatus().taggedRows > 0);
});

test('demo seeding appends to populated trackers and is safe to repeat', () => {
  const rows = sampleRows();
  Object.keys(rows).forEach(name => {
    rows[name] = rows[name].filter(row => !Object.entries(row).some(([key, value]) =>
      (key === 'storeId' ? name === '1_stores' : key.endsWith('Id')) && String(value || '').startsWith('demo-')));
  });
  const demoTools = loadDemoTools(rows);
  let setupCalls = 0;
  demoTools.setupStorePilot = () => { setupCalls += 1; };
  demoTools.getStorePilotDashboardData = () => ({ ok: true });
  demoTools.storePilotAppendObject_ = (sheetName, row) => rows[sheetName].push(row);
  demoTools.saveStorePilotStore = store => {
    const saved = { ...store, storeId: `demo-store-${rows['1_stores'].length}` };
    rows['1_stores'].push(saved);
    return saved;
  };
  demoTools.saveStorePilotTransaction = transaction => rows['3_transactions'].push(transaction);
  ['saveStorePilotProductPurchase', 'saveStorePilotPayout', 'saveStorePilotAdSpend',
    'saveStorePilotSubscription', 'saveStorePilotDebtPayment'].forEach(name => { demoTools[name] = () => ({}); });
  demoTools.saveStorePilotDebt = debt => ({ debtId: debt.debtId });

  const first = demoTools.fillStorePilotDemoData();
  const storeCount = rows['1_stores'].length;
  const transactionCount = rows['3_transactions'].length;
  const second = demoTools.fillStorePilotDemoData();

  assert.equal(first.alreadySeeded, false);
  assert.equal(first.seededStores, 5);
  assert.equal(second.alreadySeeded, true);
  assert.equal(setupCalls, 2);
  assert.equal(rows['1_stores'].length, storeCount);
  assert.equal(rows['3_transactions'].length, transactionCount);
  assert.ok(rows['1_stores'].some(row => row.storeId === 'real-store'));
  assert.ok(rows['3_transactions'].some(row => row.transactionId === 'tx-user'));
});

test('demo status still exposes cleanup when only partial sample rows remain', () => {
  const demoTools = loadDemoTools(sampleRows());

  const status = demoTools.getStorePilotDemoDataStatus([], [], [[{ rateId: 'demo-rate-0' }]]);

  assert.equal(status.hasDemoData, true);
  assert.equal(status.taggedRows, 1);
});
