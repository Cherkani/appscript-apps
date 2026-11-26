const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadAppsScriptFinanceCore() {
  const source = fs.readFileSync(path.join(__dirname, '..', '00_finance_core.gs'), 'utf8');
  const context = { Number, Error, isFinite, Math };
  vm.runInNewContext(source, context);
  return context;
}

test('Apps Script finance core converts and records MAD balances', () => {
  const core = loadAppsScriptFinanceCore();
  assert.deepEqual(JSON.parse(JSON.stringify(core.storePilotConvertToMad_(100, 'CAD', 6.85))), {
    originalAmount: 100,
    currency: 'CAD',
    rateToMad: 6.85,
    madAmount: 685,
  });

  assert.deepEqual(JSON.parse(JSON.stringify(core.storePilotCalculateBalances_([
    { type: 'capital', direction: 'inflow', madAmount: 10000 },
    { type: 'payout', direction: 'inflow', madAmount: 4000 },
    { type: 'facebook_ads', direction: 'outflow', madAmount: 500 },
  ]))), {
    initialCapital: 10000,
    totalInflows: 14000,
    totalOutflows: 500,
    availableCash: 13500,
    estimatedProfit: 3500,
  });
});
