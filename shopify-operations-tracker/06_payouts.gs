function getStorePilotPayouts() {
  return storePilotObjectsFromSheet_(storePilotSheet_('6_payouts'));
}

function saveStorePilotPayout(payout) {
  if (!payout || !payout.storeId) throw new Error('Store is required.');
  var gross = Number(payout.grossAmount);
  var fees = Number(payout.fees || 0);
  var adjustments = Number(payout.adjustments || 0);
  if (!isFinite(gross) || gross <= 0) throw new Error('Gross payout must be positive.');
  if (!isFinite(fees) || fees < 0 || !isFinite(adjustments)) throw new Error('Invalid payout fees or adjustments.');

  var net = gross - fees + adjustments;
  if (net <= 0) throw new Error('Net payout must be positive.');
  var rate = storePilotRateForSave_(payout.currency, payout.rateToMad);
  var conversion = storePilotConvertToMad_(net, payout.currency, rate.rateToMad);
  var payoutId = payout.payoutId || 'payout-' + Utilities.getUuid().slice(0, 8);
  if (payout.reference && storePilotReferenceExists_(payout.reference)) throw new Error('This payout reference already exists.');

  var normalized = {
    payoutId: payoutId,
    storeId: payout.storeId,
    payoutDate: payout.payoutDate || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    grossAmount: gross,
    fees: fees,
    adjustments: adjustments,
    netAmount: net,
    currency: conversion.currency,
    rateToMad: conversion.rateToMad,
    madAmount: conversion.madAmount,
    status: payout.status || 'received',
    reference: payout.reference || '',
    note: payout.note || '',
    rateDate: rate.rateDate,
    rateSource: rate.source
  };
  storePilotAppendObject_('6_payouts', normalized);
  saveStorePilotTransaction({
    transactionId: payoutId,
    storeId: normalized.storeId,
    date: normalized.payoutDate,
    type: 'payout',
    category: 'shopify_payout',
    amount: normalized.netAmount,
    currency: normalized.currency,
    rateToMad: normalized.rateToMad,
    rateDate: normalized.rateDate,
    rateSource: normalized.rateSource,
    reference: normalized.reference,
    note: normalized.note
  });
  return normalized;
}
