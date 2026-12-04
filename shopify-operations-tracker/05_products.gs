function getStorePilotProducts() {
  return storePilotObjectsFromSheet_(storePilotSheet_('5_products'));
}

function saveStorePilotProductPurchase(product) {
  if (!product || !product.storeId || !product.productName) throw new Error('Store and product name are required.');
  var quantity = Number(product.quantity || 1);
  var unitPrice = Number(product.unitPrice);
  if (!isFinite(quantity) || quantity <= 0 || !isFinite(unitPrice) || unitPrice <= 0) throw new Error('Quantity and unit price must be positive.');
  var total = quantity * unitPrice;
  var rate = storePilotRateForSave_(product.currency, product.rateToMad);
  var conversion = storePilotConvertToMad_(total, product.currency, rate.rateToMad);
  var itemId = product.itemId || 'item-' + Utilities.getUuid().slice(0, 8);
  var normalized = {
    itemId: itemId,
    storeId: product.storeId,
    purchaseDate: product.purchaseDate || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    sku: product.sku || '',
    productName: String(product.productName).trim(),
    variant: product.variant || '',
    supplier: product.supplier || '',
    quantity: quantity,
    unitPrice: unitPrice,
    totalPrice: total,
    currency: conversion.currency,
    rateToMad: conversion.rateToMad,
    madAmount: conversion.madAmount,
    note: product.note || '',
    rateDate: rate.rateDate,
    rateSource: rate.source
  };
  storePilotAppendObject_('5_products', normalized);
  saveStorePilotTransaction({
    transactionId: itemId,
    storeId: normalized.storeId,
    date: normalized.purchaseDate,
    type: 'product_purchase',
    category: 'products',
    amount: normalized.totalPrice,
    currency: normalized.currency,
    rateToMad: normalized.rateToMad,
    rateDate: normalized.rateDate,
    rateSource: normalized.rateSource,
    reference: normalized.itemId,
    note: normalized.productName + (normalized.variant ? ' · ' + normalized.variant : '')
  });
  return normalized;
}
