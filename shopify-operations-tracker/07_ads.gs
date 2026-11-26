function getStorePilotAdSpend() {
  return storePilotObjectsFromSheet_(storePilotSheet_('7_ad_spend'));
}

function saveStorePilotAdSpend(adSpend) {
  if (!adSpend || !adSpend.storeId) throw new Error('Store is required.');
  var amount = Number(adSpend.amount);
  if (!isFinite(amount) || amount <= 0) throw new Error('Ad spend amount must be positive.');
  var rate = adSpend.rateToMad || (storePilotLatestRateFor_(adSpend.currency) || {}).rateToMad;
  if (!rate) throw new Error('No exchange rate found for this ad currency.');
  var conversion = storePilotConvertToMad_(amount, adSpend.currency, rate);
  var adSpendId = adSpend.adSpendId || 'ads-' + Utilities.getUuid().slice(0, 8);
  var normalized = {
    adSpendId: adSpendId,
    storeId: adSpend.storeId,
    date: adSpend.date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    campaignName: adSpend.campaignName || '',
    adAccount: adSpend.adAccount || '',
    amount: amount,
    currency: adSpend.currency,
    rateToMad: conversion.rateToMad,
    madAmount: conversion.madAmount,
    objective: adSpend.objective || '',
    note: adSpend.note || ''
  };
  storePilotAppendObject_('7_ad_spend', normalized);
  saveStorePilotTransaction({
    transactionId: adSpendId,
    storeId: normalized.storeId,
    date: normalized.date,
    type: 'facebook_ads',
    category: 'facebook_ads',
    amount: normalized.amount,
    currency: normalized.currency,
    rateToMad: normalized.rateToMad,
    rateSource: 'ad_spend',
    reference: normalized.adSpendId,
    note: normalized.note
  });
  return normalized;
}
