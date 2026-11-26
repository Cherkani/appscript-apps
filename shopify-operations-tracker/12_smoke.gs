function seedStorePilotSmokeData() {
  setupStorePilot();
  if (getStorePilotStores().length === 0) {
    saveStorePilotStore({ storeName: 'Demo North Star', shopifyDomain: 'demo-north-star.myshopify.com', defaultCurrency: 'CAD', lowBalanceThreshold: 1000 });
  }
  var store = getStorePilotStores()[0];
  if (getStorePilotTransactions().length === 0) {
    saveStorePilotTransaction({ transactionId: 'smoke-capital', storeId: store.storeId, date: '2026-01-01', type: 'capital', category: 'capital', amount: 1000, currency: 'CAD', rateToMad: 6.8, rateSource: 'smoke' });
    saveStorePilotTransaction({ transactionId: 'smoke-ads', storeId: store.storeId, date: '2026-01-03', type: 'facebook_ads', category: 'facebook_ads', amount: 100, currency: 'CAD', rateToMad: 6.8, rateSource: 'smoke' });
    saveStorePilotTransaction({ transactionId: 'smoke-payout', storeId: store.storeId, date: '2026-01-05', type: 'payout', category: 'shopify_payout', amount: 500, currency: 'CAD', rateToMad: 6.8, rateSource: 'smoke' });
  }
  return getStorePilotDashboardData();
}
