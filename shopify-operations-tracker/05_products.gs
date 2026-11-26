function getStorePilotProducts() {
  return storePilotObjectsFromSheet_(storePilotSheet_('5_products'));
}

function saveStorePilotProductPurchase(product) {
  if (!product || !product.storeId || !product.productName) throw new Error('Store and product name are required.');
  var quantity = Number(product.quantity || 1);
  var unitPrice = Number(product.unitPrice);
  if (!isFinite(quantity) || quantity <= 0 || !isFinite(unitPrice) || unitPrice <= 0) throw new Error('Quantity and unit price must be positive.');
  var total = quantity * unitPrice;
  var rate = product.rateToMad || (storePilotLatestRateFor_(product.currency) || {}).rateToMad;
  if (!rate) throw new Error('No exchange rate found for this product currency.');
  var conversion = storePilotConvertToMad_(total, product.currency, rate);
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
    currency: product.currency,
    rateToMad: conversion.rateToMad,
    madAmount: conversion.madAmount,
    note: product.note || ''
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
    rateSource: 'product_purchase',
    reference: normalized.itemId,
    note: normalized.productName + (normalized.variant ? ' · ' + normalized.variant : '')
  });
  return normalized;
}
