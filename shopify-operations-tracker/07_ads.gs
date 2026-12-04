function getStorePilotAdSpend() {
  return storePilotObjectsFromSheet_(storePilotSheet_('7_ad_spend'));
}

function saveStorePilotAdSpend(adSpend) {
  if (!adSpend || !adSpend.storeId) throw new Error('Store is required.');
  var amount = Number(adSpend.amount);
  if (!isFinite(amount) || amount <= 0) throw new Error('Ad spend amount must be positive.');
  var rate = storePilotRateForSave_(adSpend.currency, adSpend.rateToMad);
  var conversion = storePilotConvertToMad_(amount, adSpend.currency, rate.rateToMad);
  var adSpendId = adSpend.adSpendId || 'ads-' + Utilities.getUuid().slice(0, 8);
  var normalized = {
    adSpendId: adSpendId,
    storeId: adSpend.storeId,
    date: adSpend.date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    campaignName: adSpend.campaignName || '',
    adAccount: adSpend.adAccount || '',
    amount: amount,
    currency: conversion.currency,
    rateToMad: conversion.rateToMad,
    madAmount: conversion.madAmount,
    objective: adSpend.objective || '',
    note: adSpend.note || '',
    rateDate: rate.rateDate,
    rateSource: rate.source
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
    rateDate: normalized.rateDate,
    rateSource: normalized.rateSource,
    reference: normalized.adSpendId,
    note: normalized.note
  });
  return normalized;
}
