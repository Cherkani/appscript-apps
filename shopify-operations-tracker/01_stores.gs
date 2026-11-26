function getStorePilotStores() {
  var sheet = storePilotSheet_('1_stores');
  return storePilotObjectsFromSheet_(sheet);
}

function saveStorePilotStore(store) {
  if (!store || !String(store.storeName || '').trim()) throw new Error('Store name is required.');
  if (!store.shopifyDomain) throw new Error('Shopify domain or identifier is required.');
  if (STOREPILOT_SUPPORTED_CURRENCIES.indexOf(store.defaultCurrency || 'CAD') === -1) {
    throw new Error('Default currency must be CAD, AUD, or GBP.');
  }

  var normalized = {
    storeId: store.storeId || 'store-' + Utilities.getUuid().slice(0, 8),
    storeName: String(store.storeName).trim(),
    shopifyDomain: String(store.shopifyDomain).trim(),
    defaultCurrency: store.defaultCurrency || 'CAD',
    timezone: store.timezone || Session.getScriptTimeZone(),
    reminderLeadDays: Number(store.reminderLeadDays || 3),
    lowBalanceThreshold: Number(store.lowBalanceThreshold || 0),
    active: true
  };

  storePilotAppendObject_('1_stores', normalized);
  return normalized;
}
