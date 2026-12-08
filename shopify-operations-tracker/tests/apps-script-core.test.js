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

function loadAppsScriptExchangeRates() {
  const source = fs.readFileSync(path.join(__dirname, '..', '04_exchange_rates.gs'), 'utf8');
  let fetchUrl = null;
  const context = {
    Number,
    Error,
    isFinite,
    Math,
    Date,
    STOREPILOT_SUPPORTED_CURRENCIES: ['CAD', 'AUD', 'GBP'],
    storePilotAssertCurrency_: currency => {
      if (!['CAD', 'AUD', 'GBP'].includes(currency)) throw new Error(`Unsupported currency: ${currency}`);
    },
    storePilotAssertPositiveNumber_: (value, label) => {
      if (!isFinite(Number(value)) || Number(value) <= 0) throw new Error(`${label} must be positive`);
    },
    UrlFetchApp: {
      fetch: url => {
        fetchUrl = url;
        return {
          getResponseCode: () => 200,
          getContentText: () => JSON.stringify({ rate: 7.1234 }),
        };
      },
    },
    Utilities: {
      formatDate: () => '2026-12-04',
    },
    Session: { getScriptTimeZone: () => 'Africa/Casablanca' },
  };
  vm.runInNewContext(source, context);
  return { context, getFetchUrl: () => fetchUrl };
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

test('save-time rate helper fetches live FX unless a manual override is supplied', () => {
  const rates = loadAppsScriptExchangeRates();
  const live = rates.context.storePilotRateForSave_('CAD');
  assert.equal(rates.getFetchUrl(), 'https://api.frankfurter.dev/v2/rate/cad/mad');
  assert.equal(live.rateToMad, 7.1234);
  assert.equal(live.source, 'Frankfurter live at save');

  const manual = rates.context.storePilotRateForSave_('CAD', 6.85);
  assert.equal(manual.rateToMad, 6.85);
  assert.equal(manual.source, 'manual');

  rates.context.UrlFetchApp.fetch = () => { throw new Error('network unavailable'); };
  rates.context.storePilotLatestRateFor_ = () => ({ rateToMad: 6.9, rateDate: '2026-12-03' });
  const fallback = rates.context.storePilotRateForSave_('CAD');
  assert.equal(fallback.rateToMad, 6.9);
  assert.equal(fallback.rateDate, '2026-12-03');
  assert.equal(fallback.source, 'cached after live failure');
});

test('live exchange rate helper defaults to USD with no args and rejects empty currency string', () => {
  const rates = loadAppsScriptExchangeRates();
  const core = loadAppsScriptFinanceCore();
  rates.context.storePilotAssertCurrency_ = core.storePilotAssertCurrency_;
  const quote = rates.context.getStorePilotLiveExchangeRate();
  assert.equal(quote.currency, 'USD');
  assert.equal(rates.getFetchUrl(), 'https://api.frankfurter.dev/v2/rate/usd/mad');
  assert.throws(() => rates.context.getStorePilotLiveExchangeRate(''), /Unsupported currency: \(empty\)/);
});

test('linked money records preserve the saved FX date and source in the ledger', () => {
  for (const file of ['05_products.gs', '06_payouts.gs', '07_ads.gs', '09_debts.gs']) {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.match(source, /rateDate:\s*(?:normalized|rate)\.rateDate/);
    assert.match(source, /rateSource:\s*(?:normalized|rate)\.source/);
  }
});
