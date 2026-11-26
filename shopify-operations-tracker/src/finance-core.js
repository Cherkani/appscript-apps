const SUPPORTED_CURRENCIES = ['CAD', 'AUD', 'GBP'];
const REPORTING_CURRENCY = 'MAD';

const INFLOW_TYPES = new Set(['capital', 'payout', 'revenue', 'other_income']);

function assertPositiveNumber(value, label) {
  if (!Number.isFinite(Number(value)) || Number(value) <= 0) {
    throw new Error(`${label} must be a positive number`);
  }
}

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function assertSupportedCurrency(currency) {
  if (!SUPPORTED_CURRENCIES.includes(currency)) {
    throw new Error(`Unsupported currency: ${currency}`);
  }
}

function convertToMad({ amount, currency, rateToMad }) {
  assertPositiveNumber(amount, 'Amount');
  assertSupportedCurrency(currency);
  assertPositiveNumber(rateToMad, 'Exchange rate');

  return {
    originalAmount: Number(amount),
    currency,
    rateToMad: Number(rateToMad),
    madAmount: roundMoney(Number(amount) * Number(rateToMad)),
  };
}

function settleMadAmount({ estimatedMadAmount, actualMadAmount }) {
  assertPositiveNumber(estimatedMadAmount, 'Estimated MAD amount');
  if (!Number.isFinite(Number(actualMadAmount)) || Number(actualMadAmount) < 0) {
    throw new Error('Actual MAD amount must be zero or positive');
  }
  return {
    estimatedMadAmount: roundMoney(estimatedMadAmount),
    actualMadAmount: roundMoney(actualMadAmount),
    fxAdjustmentMad: roundMoney(Number(actualMadAmount) - Number(estimatedMadAmount)),
  };
}

function normalizeTransaction(input) {
  if (!input || typeof input !== 'object') {
    throw new Error('Transaction is required');
  }

  const conversion = convertToMad(input);
  const type = String(input.type || '').trim();
  if (!type) throw new Error('Transaction type is required');

  const direction = input.direction || (INFLOW_TYPES.has(type) ? 'inflow' : 'outflow');
  if (!['inflow', 'outflow'].includes(direction)) {
    throw new Error(`Invalid transaction direction: ${direction}`);
  }

  return {
    ...input,
    type,
    direction,
    amount: conversion.originalAmount,
    currency: conversion.currency,
    rateToMad: conversion.rateToMad,
    madAmount: conversion.madAmount,
  };
}

function calculateBalances(transactions) {
  const rows = (transactions || []).map(normalizeBalanceRow);
  const totalInflows = roundMoney(sum(rows.filter(row => row.direction === 'inflow')));
  const totalOutflows = roundMoney(sum(rows.filter(row => row.direction === 'outflow')));
  const initialCapital = roundMoney(sum(rows.filter(row => row.type === 'capital' && row.direction === 'inflow')));
  const operatingInflows = totalInflows - initialCapital;

  return {
    initialCapital,
    totalInflows,
    totalOutflows,
    availableCash: roundMoney(totalInflows - totalOutflows),
    estimatedProfit: roundMoney(operatingInflows - totalOutflows),
  };
}

function calculateDebtProgress(originalMadAmount, remainingMadAmount) {
  assertPositiveNumber(originalMadAmount, 'Original debt amount');
  if (!Number.isFinite(Number(remainingMadAmount)) || Number(remainingMadAmount) < 0) {
    throw new Error('Remaining debt amount must be zero or positive');
  }
  const remaining = Math.min(Number(originalMadAmount), Number(remainingMadAmount));
  return {
    remainingMadAmount: roundMoney(remaining),
    paidMadAmount: roundMoney(Number(originalMadAmount) - remaining),
    paidPercent: Math.round(((Number(originalMadAmount) - remaining) / Number(originalMadAmount)) * 100),
  };
}

function normalizeBalanceRow(row) {
  if (!row || !['inflow', 'outflow'].includes(row.direction)) {
    throw new Error('Balance row requires a valid direction');
  }
  assertPositiveNumber(row.madAmount, 'MAD amount');
  return {
    type: row.type || 'other',
    direction: row.direction,
    madAmount: Number(row.madAmount),
  };
}

function sum(rows) {
  return rows.reduce((total, row) => total + row.madAmount, 0);
}

if (typeof module !== 'undefined') {
  module.exports = {
    SUPPORTED_CURRENCIES,
    REPORTING_CURRENCY,
    convertToMad,
    settleMadAmount,
    calculateBalances,
    calculateDebtProgress,
    normalizeTransaction,
  };
}
