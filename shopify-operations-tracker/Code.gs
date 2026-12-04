var STOREPILOT_SPREADSHEET_ID = '1C9HnQ8bJ4PwuFC6M2fPsh8Z1qVDJn-g-UYjUjt6MCXY';
var STOREPILOT_SPREADSHEET_ = null;

function storePilotSpreadsheet_() {
  // Reuse the spreadsheet handle for the duration of an Apps Script
  // invocation. The dashboard reads several tabs, and reopening the same
  // spreadsheet for every getter adds avoidable network latency.
  if (!STOREPILOT_SPREADSHEET_) STOREPILOT_SPREADSHEET_ = SpreadsheetApp.openById(STOREPILOT_SPREADSHEET_ID);
  return STOREPILOT_SPREADSHEET_;
}

function storePilotDashboardCacheKey_(filters) {
  var version = '1';
  if (typeof PropertiesService !== 'undefined') {
    var properties = PropertiesService.getScriptProperties();
    if (properties && typeof properties.getProperty === 'function') {
      version = properties.getProperty('STOREPILOT_CACHE_VERSION') || version;
    }
  }
  filters = filters || {};
  return 'storepilot-dashboard:' + version + ':' + (filters.storeId || '') + ':' + (filters.month || '');
}

function storePilotInvalidateDashboardCache_() {
  if (typeof PropertiesService === 'undefined') return;
  var properties = PropertiesService.getScriptProperties();
  if (!properties || typeof properties.getProperty !== 'function' || typeof properties.setProperty !== 'function') return;
  var current = Number(properties.getProperty('STOREPILOT_CACHE_VERSION') || 1);
  properties.setProperty('STOREPILOT_CACHE_VERSION', String(current + 1));
}

function storePilotReadDashboardCache_(key) {
  if (typeof CacheService === 'undefined') return null;
  var cached = CacheService.getScriptCache().get(key);
  return cached ? JSON.parse(cached) : null;
}

function storePilotWriteDashboardCache_(key, data) {
  if (typeof CacheService === 'undefined') return;
  var serialized = JSON.stringify(data);
  if (serialized.length <= 90000) CacheService.getScriptCache().put(key, serialized, 30);
}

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
  filters = filters || {};
  var cacheKey = storePilotDashboardCacheKey_(filters);
  var cached = storePilotReadDashboardCache_(cacheKey);
  if (cached) return cached;

  var setup = getStorePilotSetupStatus();
  if (!setup.ready) {
    var emptyResult = {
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
    storePilotWriteDashboardCache_(cacheKey, emptyResult);
    return emptyResult;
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
  if (filters.storeId) transactions = transactions.filter(function(row) { return row.storeId === filters.storeId; });
  if (filters.month) transactions = transactions.filter(function(row) { return storePilotDateKey_(row.date).slice(0, 7) === filters.month; });
  var result = {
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
  storePilotWriteDashboardCache_(cacheKey, result);
  return result;
}
