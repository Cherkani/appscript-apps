function getStorePilotDebts() {
  return storePilotObjectsFromSheet_(storePilotSheet_('9_debts'));
}

function saveStorePilotDebt(debt) {
  if (!debt || !debt.personEntity) throw new Error('Person or entity is required.');
  var amount = Number(debt.originalAmount);
  if (!isFinite(amount) || amount <= 0) throw new Error('Debt amount must be positive.');
  var rate = storePilotRateForSave_(debt.currency, debt.rateToMad);
  var conversion = storePilotConvertToMad_(amount, debt.currency, rate.rateToMad);
  var normalized = {
    debtId: debt.debtId || 'debt-' + Utilities.getUuid().slice(0, 8),
    debtType: debt.debtType || 'global',
    storeId: debt.storeId || '',
    personEntity: String(debt.personEntity).trim(),
    direction: debt.direction || 'i_owe',
    originalAmount: amount,
    currency: conversion.currency,
    rateToMad: conversion.rateToMad,
    madAmount: conversion.madAmount,
    startDate: debt.startDate || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    dueDate: debt.dueDate || '',
    paidMadAmount: 0,
    remainingMadAmount: conversion.madAmount,
    status: 'open',
    note: debt.note || '',
    rateDate: rate.rateDate,
    rateSource: rate.source
  };
  storePilotAppendObject_('9_debts', normalized);
  return normalized;
}

function saveStorePilotDebtPayment(payment) {
  if (!payment || !payment.debtId) throw new Error('Debt is required.');
  var debt = getStorePilotDebts().filter(function(item) { return item.debtId === payment.debtId; })[0];
  if (!debt) throw new Error('Debt not found.');
  var amount = Number(payment.amount);
  if (!isFinite(amount) || amount <= 0) throw new Error('Valid payment amount is required.');
  var rate = storePilotRateForSave_(payment.currency, payment.rateToMad);
  var conversion = storePilotConvertToMad_(amount, payment.currency, rate.rateToMad);
  var paymentId = payment.paymentId || 'debt-payment-' + Utilities.getUuid().slice(0, 8);
  if (storePilotIdExists_('10_debt_payments', 'paymentId', paymentId) || storePilotIdExists_('3_transactions', 'transactionId', paymentId)) {
    throw new Error('A debt payment with this ID already exists.');
  }
  var paid = Number(debt.paidMadAmount || 0) + conversion.madAmount;
  var remaining = Math.max(0, Number(debt.madAmount) - paid);
  storePilotAppendObject_('10_debt_payments', {
    paymentId: paymentId,
    debtId: debt.debtId,
    paymentDate: payment.paymentDate || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    amount: amount,
    currency: payment.currency,
    rateToMad: conversion.rateToMad,
    madAmount: conversion.madAmount,
    rateDate: rate.rateDate,
    rateSource: rate.source,
    note: payment.note || ''
  });
  saveStorePilotTransaction({
    transactionId: paymentId,
    storeId: debt.storeId || payment.storeId || 'global',
    date: payment.paymentDate || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    type: 'debt_payment',
    category: debt.debtType === 'shopify' ? 'shopify_debt' : 'global_debt',
    direction: debt.direction === 'owed_to_me' ? 'inflow' : 'outflow',
    amount: amount,
    currency: conversion.currency,
    rateToMad: conversion.rateToMad,
    rateDate: rate.rateDate,
    rateSource: rate.source,
    reference: paymentId,
    note: payment.note || ''
  });
  storePilotUpdateById_('9_debts', 'debtId', debt.debtId, {
    paidMadAmount: paid,
    remainingMadAmount: remaining,
    status: remaining === 0 ? 'settled' : 'partially_paid'
  });
  return { debtId: debt.debtId, paidMadAmount: paid, remainingMadAmount: remaining };
}

function storePilotUpdateById_(sheetName, idHeader, idValue, updates) {
  var sheet = storePilotSheet_(sheetName);
  var headers = storePilotHeaders_(sheet);
  var idIndex = headers.indexOf(idHeader);
  var rows = sheet.getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), headers.length).getValues();
  for (var rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    if (rows[rowIndex][idIndex] === idValue) {
      Object.keys(updates).forEach(function(key) {
        var column = headers.indexOf(key);
        if (column > -1) sheet.getRange(rowIndex + 2, column + 1).setValue(updates[key]);
      });
      storePilotInvalidateDashboardCache_();
      return true;
    }
  }
  throw new Error('Record not found in ' + sheetName + '.');
}
