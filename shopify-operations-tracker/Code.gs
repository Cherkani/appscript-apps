function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('StorePilot Ledger')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include(filename) {
  // Evaluate partials as templates so nested includes in dashboard.html are
  // expanded instead of being displayed literally in the rendered app.
  return HtmlService.createTemplateFromFile(filename).evaluate().getContent();
}

function getStorePilotDashboardData(filters) {
  var setup = getStorePilotSetupStatus();
  if (!setup.ready) {
    return {
      setup: setup,
      demoData: { hasDemoData: false, taggedRows: 0 },
      stores: [],
      payouts: [], adSpend: [], products: [], subscriptions: [],
      rates: [],
      transactions: [],
      balances: { initialCapital: 0, totalInflows: 0, totalOutflows: 0, availableCash: 0, estimatedProfit: 0 },
      upcomingBills: [],
      debts: []
    };
  }
  var allTransactions = getStorePilotTransactions();
  var stores = getStorePilotStores();
  var subscriptions = getStorePilotSubscriptions();
  var payouts = getStorePilotPayouts();
  var adSpend = getStorePilotAdSpend();
  var products = getStorePilotProducts();
  var rates = getLatestStorePilotRates();
  var debts = getStorePilotDebts();
  var transactions = allTransactions.slice();
  filters = filters || {};
  if (filters.storeId) transactions = transactions.filter(function(row) { return row.storeId === filters.storeId; });
  if (filters.month) transactions = transactions.filter(function(row) { return storePilotDateKey_(row.date).slice(0, 7) === filters.month; });
  return {
    setup: setup,
    demoData: getStorePilotDemoDataStatus(stores, allTransactions, [
      rates,
      products,
      payouts,
      adSpend,
      subscriptions,
      debts
    ]),
    stores: stores,
    availableMonths: Array.from(new Set(allTransactions.map(function(row) { return storePilotDateKey_(row.date).slice(0, 7); }).filter(Boolean))).sort().reverse(),
    payouts: payouts,
    adSpend: adSpend,
    products: products,
    subscriptions: subscriptions,
    rates: rates,
    transactions: transactions.slice(-100).reverse(),
    balances: storePilotCalculateBalances_(transactions),
    aggregates: getStorePilotDashboardAggregates(transactions),
    upcomingBills: getStorePilotUpcomingBills(subscriptions),
    debts: debts
  };
}
