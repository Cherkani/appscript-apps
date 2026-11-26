function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('StorePilot Ledger')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function getStorePilotDashboardData(filters) {
  var setup = getStorePilotSetupStatus();
  if (!setup.ready) {
    return {
      setup: setup,
      stores: [],
      rates: [],
      transactions: [],
      balances: { initialCapital: 0, totalInflows: 0, totalOutflows: 0, availableCash: 0, estimatedProfit: 0 },
      upcomingBills: [],
      debts: []
    };
  }
  var transactions = getStorePilotTransactions();
  filters = filters || {};
  if (filters.storeId) transactions = transactions.filter(function(row) { return row.storeId === filters.storeId; });
  if (filters.month) transactions = transactions.filter(function(row) { return String(row.date).slice(0, 7) === filters.month; });
  return {
    setup: setup,
    stores: getStorePilotStores(),
    rates: getLatestStorePilotRates(),
    transactions: transactions.slice(-100).reverse(),
    balances: storePilotCalculateBalances_(transactions),
    aggregates: getStorePilotDashboardAggregates(transactions),
    upcomingBills: getStorePilotUpcomingBills(),
    debts: getStorePilotDebts()
  };
}
