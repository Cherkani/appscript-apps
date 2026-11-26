const test = require('node:test');
const assert = require('node:assert/strict');

const {
  SUPPORTED_CURRENCIES,
  REPORTING_CURRENCY,
  convertToMad,
  settleMadAmount,
  calculateBalances,
  calculateDebtProgress,
  normalizeTransaction,
} = require('../src/finance-core');

test('accepts the three operating currencies and MAD as reporting currency', () => {
  assert.deepEqual(SUPPORTED_CURRENCIES, ['CAD', 'AUD', 'GBP']);
  assert.equal(REPORTING_CURRENCY, 'MAD');
});

test('converts a withdrawal into MAD using the recorded rate', () => {
  const result = convertToMad({ amount: 100, currency: 'CAD', rateToMad: 6.85 });

  assert.equal(result.originalAmount, 100);
  assert.equal(result.currency, 'CAD');
  assert.equal(result.rateToMad, 6.85);
  assert.equal(result.madAmount, 685);
});

test('records the actual bank settlement separately from the estimate', () => {
  assert.deepEqual(settleMadAmount({ estimatedMadAmount: 685, actualMadAmount: 676 }), {
    estimatedMadAmount: 685,
    actualMadAmount: 676,
    fxAdjustmentMad: -9,
  });
});

test('rejects unsupported currencies and invalid rates', () => {
  assert.throws(
    () => convertToMad({ amount: 10, currency: 'USD', rateToMad: 10 }),
    /Unsupported currency/
  );
  assert.throws(
    () => convertToMad({ amount: 10, currency: 'CAD', rateToMad: 0 }),
    /rate must be a positive number/
  );
});

test('normalizes transactions without changing the original amount', () => {
  const transaction = normalizeTransaction({
    id: 'tx-1',
    type: 'expense',
    category: 'facebook_ads',
    amount: 25,
    currency: 'GBP',
    rateToMad: 12.4,
  });

  assert.equal(transaction.amount, 25);
  assert.equal(transaction.currency, 'GBP');
  assert.equal(transaction.madAmount, 310);
  assert.equal(transaction.direction, 'outflow');
});

test('separates available cash from estimated profit and capital', () => {
  const balances = calculateBalances([
    { type: 'capital', direction: 'inflow', madAmount: 10000 },
    { type: 'payout', direction: 'inflow', madAmount: 4000 },
    { type: 'product_purchase', direction: 'outflow', madAmount: 1500 },
    { type: 'facebook_ads', direction: 'outflow', madAmount: 500 },
  ]);

  assert.equal(balances.initialCapital, 10000);
  assert.equal(balances.totalInflows, 14000);
  assert.equal(balances.totalOutflows, 2000);
  assert.equal(balances.availableCash, 12000);
  assert.equal(balances.estimatedProfit, 2000);
});

test('calculates debt progress without allowing negative remaining debt', () => {
  assert.deepEqual(calculateDebtProgress(1000, 250), {
    remainingMadAmount: 250,
    paidMadAmount: 750,
    paidPercent: 75,
  });
  assert.throws(() => calculateDebtProgress(1000, -20), /zero or positive/);
});
