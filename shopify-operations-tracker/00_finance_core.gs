var STOREPILOT_SUPPORTED_CURRENCIES = ['MAD', 'USD', 'CAD', 'AUD', 'GBP'];
var STOREPILOT_REPORTING_CURRENCY = 'MAD';
var STOREPILOT_INFLOW_TYPES = ['capital', 'payout', 'revenue', 'other_income'];

function storePilotDateKey_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(value || '').slice(0, 10);
}

function storePilotRoundMoney_(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function storePilotAssertPositiveNumber_(value, label) {
  if (!isFinite(Number(value)) || Number(value) <= 0) {
    throw new Error(label + ' must be a positive number');
  }
}

function storePilotAssertCurrency_(currency) {
  if (STOREPILOT_SUPPORTED_CURRENCIES.indexOf(currency) === -1) {
    throw new Error('Unsupported currency: ' + (currency || '(empty)') + '. Supported: ' + STOREPILOT_SUPPORTED_CURRENCIES.join(', '));
  }
}

function storePilotConvertToMad_(amount, currency, rateToMad) {
  storePilotAssertPositiveNumber_(amount, 'Amount');
  storePilotAssertCurrency_(currency);
  storePilotAssertPositiveNumber_(rateToMad, 'Exchange rate');
  return {
    originalAmount: Number(amount),
    currency: currency,
    rateToMad: Number(rateToMad),
    madAmount: storePilotRoundMoney_(Number(amount) * Number(rateToMad))
  };
}

function storePilotCalculateBalances_(transactions) {
  var initialCapital = 0;
  var totalInflows = 0;
  var totalOutflows = 0;

  (transactions || []).forEach(function(row) {
    var amount = Number(row.madAmount || 0);
    if (row.direction === 'inflow') {
      totalInflows += amount;
      if (row.type === 'capital') initialCapital += amount;
    } else if (row.direction === 'outflow') {
      totalOutflows += amount;
    }
  });

  initialCapital = storePilotRoundMoney_(initialCapital);
  totalInflows = storePilotRoundMoney_(totalInflows);
  totalOutflows = storePilotRoundMoney_(totalOutflows);

  return {
    initialCapital: initialCapital,
    totalInflows: totalInflows,
    totalOutflows: totalOutflows,
    availableCash: storePilotRoundMoney_(totalInflows - totalOutflows),
    estimatedProfit: storePilotRoundMoney_(totalInflows - initialCapital - totalOutflows)
  };
}
