function getStorePilotTransactions() {
  return storePilotObjectsFromSheet_(storePilotSheet_('3_transactions'));
}

function saveStorePilotTransaction(transaction) {
  if (!transaction || !transaction.storeId) throw new Error('Store is required.');
  if (!transaction.type) throw new Error('Transaction type is required.');

  var automaticRate = storePilotRateForSave_(transaction.currency, transaction.rateToMad);
  var conversion = storePilotConvertToMad_(transaction.amount, transaction.currency, automaticRate.rateToMad);
  var direction = transaction.direction || (STOREPILOT_INFLOW_TYPES.indexOf(transaction.type) > -1 ? 'inflow' : 'outflow');
  if (['inflow', 'outflow'].indexOf(direction) === -1) throw new Error('Invalid transaction direction.');
  var actualMadAmount = transaction.actualMadAmount === '' || transaction.actualMadAmount === null || transaction.actualMadAmount === undefined
    ? conversion.madAmount
    : Number(transaction.actualMadAmount);
  if (!isFinite(actualMadAmount) || actualMadAmount < 0) throw new Error('Actual MAD amount must be zero or positive.');

  var normalized = {
    transactionId: transaction.transactionId || 'tx-' + Utilities.getUuid().slice(0, 8),
    storeId: transaction.storeId,
    date: transaction.date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    type: transaction.type,
    category: transaction.category || transaction.type,
    direction: direction,
    amount: conversion.originalAmount,
    currency: conversion.currency,
    rateToMad: conversion.rateToMad,
    estimatedMadAmount: conversion.madAmount,
    actualMadAmount: storePilotRoundMoney_(actualMadAmount),
    fxAdjustmentMad: storePilotRoundMoney_(actualMadAmount - conversion.madAmount),
    madAmount: storePilotRoundMoney_(actualMadAmount),
    rateDate: transaction.rateDate || automaticRate.rateDate,
    rateSource: transaction.rateSource || automaticRate.source,
    reference: transaction.reference || '',
    note: transaction.note || ''
  };

  if (storePilotIdExists_('3_transactions', 'transactionId', normalized.transactionId)) {
    throw new Error('A transaction with this ID already exists.');
  }
  if (normalized.reference && storePilotReferenceExists_(normalized.reference)) {
    throw new Error('This reference already exists. Check for a duplicate import.');
  }
  storePilotAppendObject_('3_transactions', normalized);
  if (normalized.type === 'capital') {
    storePilotAppendObject_('2_capital', {
      capitalId: normalized.transactionId,
      storeId: normalized.storeId,
      date: normalized.date,
      amount: normalized.amount,
      currency: normalized.currency,
      rateToMad: normalized.rateToMad,
      madAmount: normalized.madAmount,
      rateSource: normalized.rateSource,
      note: normalized.note
    });
  }
  return normalized;
}

function storePilotLatestRateFor_(currency) {
  return getLatestStorePilotRates().filter(function(rate) { return rate.currency === currency; })[0] || null;
}

function storePilotSheet_(name) {
  var sheet = storePilotSpreadsheet_().getSheetByName(name);
  if (!sheet) throw new Error('Missing sheet ' + name + '. Run setupStorePilot() first.');
  return sheet;
}

function storePilotHeaders_(sheet) {
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
}

function storePilotObjectsFromSheet_(sheet) {
  var values;
  var lastError;
  for (var attempt = 0; attempt < 2; attempt++) {
    try {
      values = sheet.getDataRange().getValues();
      break;
    } catch (error) {
      lastError = error;
      if (attempt === 0 && typeof Utilities !== 'undefined' && Utilities.sleep) Utilities.sleep(250);
    }
  }
  if (!values) throw lastError || new Error('Could not read sheet data.');
  if (values.length < 2) return [];
  var headers = values[0].map(String);
  return values.slice(1)
    .filter(function(row) { return row.some(function(value) { return value !== ''; }); })
    .map(function(row) {
      var object = {};
      headers.forEach(function(header, index) {
        var value = row[index];
        object[header] = value instanceof Date && !isNaN(value.getTime())
          ? Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss")
          : value;
      });
      return object;
    });
}

function storePilotAppendObject_(sheetName, object) {
  var sheet = storePilotSheet_(sheetName);
  var headers = storePilotHeaders_(sheet);
  var extraHeaders = sheetName === '17_product_catalog' ? ['salePrice', 'currency'] : sheetName === '15_payout_schedule' ? ['sourceAmount', 'currency', 'lineItems'] : [];
  extraHeaders.forEach(function(header) {
    if (headers.indexOf(header) === -1) { sheet.getRange(1, headers.length + 1).setValue(header); headers.push(header); }
  });
  if (headers.indexOf('createdAt') === -1) {
    sheet.getRange(1, headers.length + 1).setValue('createdAt');
    headers.push('createdAt');
  }
  object.createdAt = new Date().toISOString();
  var row = headers.map(function(header) { return object[header] === undefined ? '' : object[header]; });
  sheet.appendRow(row);
  storePilotInvalidateDashboardCache_();
}

function storePilotIdExists_(sheetName, idHeader, idValue) {
  return storePilotObjectsFromSheet_(storePilotSheet_(sheetName)).some(function(row) { return row[idHeader] === idValue; });
}

function storePilotReferenceExists_(reference) {
  return storePilotObjectsFromSheet_(storePilotSheet_('3_transactions')).some(function(row) { return row.reference === reference; });
}
