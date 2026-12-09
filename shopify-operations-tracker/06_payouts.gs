function getStorePilotPayouts() {
  return storePilotObjectsFromSheet_(storePilotSheet_('6_payouts'));
}

function getStorePilotPayoutAccounts() {
  return storePilotObjectsFromSheet_(storePilotSheet_('14_payout_accounts'));
}

function getStorePilotPayoutSchedule() {
  return storePilotObjectsFromSheet_(storePilotSheet_('15_payout_schedule'));
}

function getStorePilotProductCatalog() {
  return storePilotObjectsFromSheet_(storePilotSheet_('17_product_catalog')).filter(function(item) { return item.active !== false; });
}

var STOREPILOT_CATALOG_CURRENCIES = ['GBP', 'CAD', 'AUD', 'USD'];

function storePilotCurrencyForCountry_(country) {
  if (country === 'UK') return 'GBP';
  if (country === 'Canada') return 'CAD';
  if (country === 'Australia') return 'AUD';
  return '';
}

function storePilotIsActivePayoutAccount_(account) {
  return Boolean(account && (account.active === true || String(account.active).toLowerCase() === 'true'));
}

function storePilotResolveCatalogProductCurrency_(storeId, requestedCurrency) {
  var currencies = getStorePilotPayoutAccounts()
    .filter(function(a) { return String(a.storeId || '').trim() === storeId && storePilotIsActivePayoutAccount_(a); })
    .map(function(a) { return storePilotCurrencyForCountry_(a.country); })
    .filter(function(c, i, list) { return c && list.indexOf(c) === i; });
  if (currencies.length === 1) return currencies[0];

  var requested = String(requestedCurrency || '').trim().toUpperCase();
  if (currencies.length > 1) {
    if (currencies.indexOf(requested) !== -1) return requested;
    throw new Error('This store has payout accounts in multiple currencies (' + currencies.join(', ') + '). Choose one of those currencies.');
  }
  if (STOREPILOT_CATALOG_CURRENCIES.indexOf(requested) !== -1) return requested;
  if (typeof getStorePilotStores === 'function') {
    var store = getStorePilotStores().filter(function(item) { return String(item.storeId || '').trim() === storeId; })[0];
    var fallback = store ? String(store.defaultCurrency || '').trim().toUpperCase() : '';
    if (STOREPILOT_CATALOG_CURRENCIES.indexOf(fallback) !== -1) return fallback;
  }
  throw new Error('Choose a valid currency (GBP, CAD, AUD, USD) or link a payout account to this store.');
}

function saveStorePilotCatalogProduct(product) {
  var storeId = product ? String(product.storeId || '').trim() : '';
  if (!product || !storeId || !String(product.productName || '').trim()) throw new Error('Store and product name are required.');
  var catalogStore = typeof getStorePilotStores === 'function' ? getStorePilotStores().filter(function(store) { return store.storeId === storeId; })[0] : null;
  if (catalogStore && catalogStore.storeStatus === 'closed') throw new Error('This store is closed. Reopen it before adding products.');
  var currency = storePilotResolveCatalogProductCurrency_(storeId, product.currency);
  var price = Number(product.salePrice);
  if (!isFinite(price) || price <= 0) throw new Error('Price must be positive.');
  var normalized = {
    productId: 'catalog-' + Utilities.getUuid().slice(0, 10),
    storeId: storeId,
    productName: String(product.productName).trim(),
    salePrice: price,
    currency: currency,
    active: true,
    createdAt: new Date()
  };
  storePilotAppendObject_('17_product_catalog', normalized);
  return normalized;
}

function saveStorePilotPayoutAccount(account) {
  if (!account || !account.storeId || !String(account.accountName || '').trim() || !String(account.iban || '').trim()) throw new Error('Store, account name, and IBAN are required.');
  if (['UK', 'Canada', 'Australia'].indexOf(account.country) === -1) throw new Error('Choose UK, Canada, or Australia.');
  var days = Number(account.durationDays);
  if ([2, 3, 5, 7].indexOf(days) === -1) throw new Error('Payout duration must be 2, 3, 5, or 7 business days.');
  var id = 'acct-' + Utilities.getUuid().slice(0, 10);
  var email = String(account.email || '').trim();
  var password = String(account.password || '');
  storePilotAppendObject_('14_payout_accounts', {accountId:id, storeId:account.storeId, accountName:String(account.accountName).trim(), country:account.country, iban:String(account.iban).trim(), durationDays:days, email:email, active:true});
  // Keep the secret server-side and never return it in dashboard data or store it in the spreadsheet.
  if (password) PropertiesService.getScriptProperties().setProperty('STOREPILOT_PAYOUT_SECRET_' + id, password);
  storePilotInvalidateDashboardCache_();
  return {accountId:id};
}

function storePilotAddBusinessDays_(dateText, days) {
  var date = new Date(String(dateText).slice(0, 10) + 'T12:00:00');
  var added = 0;
  while (added < days) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0 && date.getDay() !== 6) added++;
  }
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function saveStorePilotSale(sale) {
  if (!sale || !sale.storeId || !sale.accountId) throw new Error('Store and payout account are required.');
  var saleStore = typeof getStorePilotStores === 'function' ? getStorePilotStores().filter(function(store) { return store.storeId === sale.storeId; })[0] : null;
  if (saleStore && saleStore.storeStatus === 'closed') throw new Error('This store is closed. Reopen it before recording a new order.');
  var saleTodayKey = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var saleDateKey = String(sale.saleDate || saleTodayKey).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(saleDateKey)) throw new Error('Choose a valid order date.');
  if (saleDateKey > saleTodayKey) throw new Error('Order date cannot be in the future.');
  sale.saleDate = saleDateKey;
  var lines = [];
  if (sale.orderMode && ['products', 'amount'].indexOf(sale.orderMode) === -1) throw new Error('Choose Products or Amount.');
  if (sale.orderMode === 'products') {
    var catalog = getStorePilotProductCatalog();
    var seen = {};
    (sale.items || []).forEach(function(line) {
      var product = catalog.filter(function(p) { return p.productId === line.productId && p.storeId === sale.storeId; })[0];
      var qty = Number(line.quantity);
      if (!product || seen[line.productId] || !Number.isInteger(qty) || qty <= 0) throw new Error('Choose valid products and whole quantities from this store.');
      seen[line.productId] = true;
      lines.push({productId:product.productId, productName:product.productName, quantity:qty, price:Number(product.salePrice || product.salePriceUsd), currency:product.currency || 'USD'});
    });
    if (!lines.length) throw new Error('Select at least one product.');
    if (lines.some(function(line) { return line.currency !== lines[0].currency; })) throw new Error('Select products with the same currency in one order.');
    sale.currency = lines[0].currency;
    sale.amount = lines.reduce(function(sum, line) { return sum + line.quantity * line.price; }, 0);
    sale.quantity = lines.reduce(function(sum, line) { return sum + line.quantity; }, 0);
    sale.productName = lines.map(function(line) { return line.productName + ' × ' + line.quantity; }).join(', ');
    sale.productId = '';
  } else if (sale.orderMode === 'amount') {
    sale.productName = 'Amount order'; sale.productId = ''; sale.quantity = 1;
    if (['GBP','CAD','AUD','USD'].indexOf(sale.currency) === -1) throw new Error('Choose a valid order currency.');
  }
  var catalogProduct = null;
  var quantity = Number(sale.quantity || 1);
  if (!isFinite(quantity) || quantity <= 0) throw new Error('Quantity must be positive.');
  if (sale.productId) {
    catalogProduct = getStorePilotProductCatalog().filter(function(item) { return item.productId === sale.productId && item.storeId === sale.storeId; })[0];
    if (!catalogProduct) throw new Error('Choose a product from this store.');
  }
  var productName = String((catalogProduct && catalogProduct.productName) || sale.productName || '').trim();
  if (!productName) throw new Error('Product name is required.');
  var unitPriceUsd = catalogProduct ? Number(catalogProduct.salePriceUsd || 0) : 0;
  var currency = (String((catalogProduct && catalogProduct.currency) || '').trim() || String(sale.currency || '').trim() || 'USD').toUpperCase();
  var sourceAmount = Number(sale.amount || sale.amountUsd || ((catalogProduct && catalogProduct.salePrice || unitPriceUsd) * quantity));
  var amount = sourceAmount;
  if (currency !== 'USD') {
    amount = storePilotRoundMoney_(sourceAmount * getStorePilotLiveExchangeRate(currency).rateToMad / getStorePilotLiveExchangeRate('USD').rateToMad);
    unitPriceUsd = amount / quantity;
  }
  if (!isFinite(amount) || amount <= 0) throw new Error('Sale amount must be positive USD.');
  var account = getStorePilotPayoutAccounts().filter(function(row) { return row.accountId === sale.accountId && row.storeId === sale.storeId && storePilotIsActivePayoutAccount_(row); })[0];
  if (!account) throw new Error('Choose an active payout account linked to this store.');
  var accountCurrency = storePilotCurrencyForCountry_(account.country) || 'AUD';
  if (sale.orderMode !== 'amount' && currency !== 'USD' && currency !== accountCurrency) throw new Error('The product and payout account must use the same currency.');
  var saleDate = sale.saleDate || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var normalized = {scheduleId:'sale-' + Utilities.getUuid().slice(0, 10), storeId:sale.storeId, accountId:account.accountId, saleDate:saleDate, productName:productName, amountUsd:amount, sourceAmount:sourceAmount, currency:currency, expectedDate:storePilotAddBusinessDays_(saleDate, Number(account.durationDays)), status:'waiting', createdAt:new Date(), storeStatusConfirmed:false, productId:catalogProduct ? catalogProduct.productId : '', quantity:quantity, unitPriceUsd:unitPriceUsd, lineItems:JSON.stringify(lines)};
  storePilotAppendObject_('15_payout_schedule', normalized);
  saveStorePilotTransaction({storeId:sale.storeId, type:'sale', direction:'inflow', amount:amount, currency:'USD', date:saleDate, note:normalized.productName});
  storePilotInvalidateDashboardCache_();
  return normalized;
}

function saveStorePilotUsdExpense(expense) {
  if (!expense || !expense.storeId || ['Facebook ads','Subscription','Other'].indexOf(expense.category) === -1) throw new Error('Select a store and an expense category.');
  var amount = Number(expense.amountUsd);
  if (!isFinite(amount) || amount <= 0) throw new Error('Expense must be positive USD.');
  var occurredAt = expense.occurredAt ? new Date(expense.occurredAt) : new Date();
  if (!isFinite(occurredAt.getTime()) || occurredAt.getTime() > Date.now()) throw new Error('Choose the current time or a past expense date.');
  var row = {expenseId:'exp-' + Utilities.getUuid().slice(0, 10), storeId:expense.storeId, date:Utilities.formatDate(occurredAt, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss"), category:expense.category, amountUsd:amount, frequency:'once', description:String(expense.description || '').trim()};
  storePilotAppendObject_('16_store_expenses', row);
  saveStorePilotTransaction({storeId:row.storeId, type:'expense', direction:'outflow', amount:amount, currency:'USD', date:row.date, note:row.category + (row.description ? ': ' + row.description : '')});
  storePilotInvalidateDashboardCache_();
  return row;
}

function setStorePilotStoreStatus(storeId, status) {
  if (['open', 'closed'].indexOf(status) === -1) throw new Error('Store status must be open or closed.');
  var sheet = storePilotSheet_('1_stores');
  var headers = storePilotHeaders_(sheet);
  var idCol = headers.indexOf('storeId') + 1;
  var statusCol = headers.indexOf('storeStatus') + 1;
  if (!idCol || !statusCol) throw new Error('Run schema migration first.');
  if (sheet.getLastRow() < 2) throw new Error('Store not found.');
  var values = sheet.getRange(2, idCol, sheet.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < values.length; i++) if (String(values[i][0]) === String(storeId)) { sheet.getRange(i + 2, statusCol).setValue(status); storePilotInvalidateDashboardCache_(); return true; }
  throw new Error('Store not found.');
}

function confirmStorePilotPayoutStoreStatus(scheduleId, status) {
  if (['open', 'closed', 'wasted', 'earned'].indexOf(status) === -1) throw new Error('Choose open, closed, wasted, or earned.');
  var item = getStorePilotPayoutSchedule().filter(function(row) { return row.scheduleId === scheduleId; })[0];
  if (!item) throw new Error('Payout schedule entry not found.');
  if (item.status === 'received') throw new Error('This payout is already received.');
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  if (String(item.expectedDate).slice(0, 10) > today && status !== 'earned') throw new Error('This order is not due yet. Mark it as earned early if the store has already succeeded.');
  if (status === 'open' || status === 'closed') setStorePilotStoreStatus(item.storeId, status);
  if (status === 'earned') setStorePilotStoreStatus(item.storeId, 'open');
  var nextStatus = status === 'closed' ? 'closed' : (status === 'wasted' ? 'wasted' : (status === 'earned' ? 'earned' : 'waiting'));
  storePilotUpdateById_('15_payout_schedule', 'scheduleId', scheduleId, {storeStatusConfirmed:true, status:nextStatus});
  storePilotInvalidateDashboardCache_();
  return true;
}

function closeStorePilotStore(storeId) {
  if (!storeId) throw new Error('Store is required.');
  setStorePilotStoreStatus(storeId, 'closed');
  getStorePilotPayoutSchedule().filter(function(item) {
    return item.storeId === storeId && item.status !== 'received' && item.status !== 'wasted';
  }).forEach(function(item) {
    storePilotUpdateById_('15_payout_schedule', 'scheduleId', item.scheduleId, {storeStatusConfirmed:true, status:'closed'});
  });
  var catalogSheet = storePilotSheet_('17_product_catalog');
  var catalogRows = storePilotObjectsFromSheet_(catalogSheet);
  catalogRows.filter(function(item) { return item.storeId === storeId && item.active !== false; }).forEach(function(item) {
    storePilotUpdateById_('17_product_catalog', 'productId', item.productId, {active:false});
  });
  storePilotInvalidateDashboardCache_();
  return { storeId: storeId, status: 'closed' };
}

function saveStorePilotPayout(payout) {
  if (!payout || !payout.storeId) throw new Error('Store is required.');
  var todayKey = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var payoutDateKey = String(payout.payoutDate || todayKey).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(payoutDateKey)) throw new Error('Choose a valid payout date.');
  if (payoutDateKey > todayKey) throw new Error('Payout date cannot be in the future.');
  payout.payoutDate = payoutDateKey;
  var linkedAccount = null;
  if (payout.accountId) {
    linkedAccount = getStorePilotPayoutAccounts().filter(function(row) { return row.accountId === payout.accountId && row.storeId === payout.storeId && storePilotIsActivePayoutAccount_(row); })[0];
    if (!linkedAccount) throw new Error('Choose an active payout account linked to this store.');
    var accountCurrency = storePilotCurrencyForCountry_(linkedAccount.country) || 'CAD';
    payout.currency = accountCurrency;
  }
  var sourceMode = payout.sourceMode || 'amount';
  if (['amount', 'single_sale', 'multiple_sales'].indexOf(sourceMode) === -1) throw new Error('Choose amount, one sale, or multiple sales.');
  var selectedSales = [];
  var selectedSaleIds = [];
  var sourceUsdAmount = 0;
  var sourceUsdRateToMad = '';
  var allPayableSales = [];
  if (sourceMode === 'single_sale' || sourceMode === 'multiple_sales') {
    if (!linkedAccount) throw new Error('Choose the linked payout account first.');
    var requestedIds = Array.isArray(payout.scheduleIds) ? payout.scheduleIds.map(String) : [];
    requestedIds = requestedIds.filter(function(id, index) { return requestedIds.indexOf(id) === index; });
    if (sourceMode === 'single_sale' && requestedIds.length !== 1) throw new Error('Choose exactly one due sale.');
    if (sourceMode === 'multiple_sales' && requestedIds.length < 2) throw new Error('Choose at least two due sales, or use direct amount.');
    var payoutDate = payout.payoutDate || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    var allSales = getStorePilotPayoutSchedule();
    requestedIds.forEach(function(id) {
      var sale = allSales.filter(function(item) { return String(item.scheduleId) === id; })[0];
      if (!sale || sale.storeId !== payout.storeId || sale.accountId !== payout.accountId || (sale.status === 'received' || sale.status === 'closed' || sale.status === 'wasted')) throw new Error('One selected sale is no longer available for this payout.');
      if (String(sale.expectedDate).slice(0, 10) > payoutDate && sale.status !== 'earned') throw new Error('Selected sales have not reached their payout date yet. Mark the order as earned first.');
      if (sale.storeStatusConfirmed !== true) throw new Error('Confirm whether the store is open or closed before recording this sale payout.');
      selectedSales.push(sale);
      selectedSaleIds.push(id);
      sourceUsdAmount += Number(sale.amountUsd || 0);
    });
  }
  var rate;
  if (linkedAccount && payout.rateMode === 'automatic' && payout.rateToMad) {
    storePilotAssertPositiveNumber_(payout.rateToMad, 'Exchange rate');
    rate = { currency: payout.currency, rateToMad: Number(payout.rateToMad), rateDate: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'), source: 'Frankfurter live quote' };
  } else {
    rate = storePilotRateForSave_(payout.currency, payout.rateToMad);
  }
  var gross = Number(payout.grossAmount);
  if (sourceMode === 'single_sale' || sourceMode === 'multiple_sales') {
    sourceUsdRateToMad = Number(payout.sourceUsdRateToMad || 0);
    if (selectedSales.some(function(sale) { return !sale.currency || sale.currency !== payout.currency; }) && (!isFinite(sourceUsdRateToMad) || sourceUsdRateToMad <= 0)) throw new Error('The live USD rate is not available yet. Try again or enter the payout amount directly.');
    gross = storePilotRoundMoney_(selectedSales.reduce(function(total, sale) {
      if (sale.currency && sale.currency !== 'USD') {
        if (sale.currency === payout.currency) return total + Number(sale.sourceAmount);
        return total + Number(sale.amountUsd) * sourceUsdRateToMad / rate.rateToMad;
      }
      return total + Number(sale.amountUsd) * sourceUsdRateToMad / rate.rateToMad;
    }, 0));
  } else if (linkedAccount) {
    var today = payout.payoutDate || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    allPayableSales = getStorePilotPayoutSchedule().filter(function(sale) {
      return sale.storeId === payout.storeId && sale.accountId === payout.accountId && sale.status !== 'received' && sale.status !== 'closed' && sale.status !== 'wasted' && sale.storeStatusConfirmed === true && (sale.status === 'earned' || String(sale.expectedDate).slice(0, 10) <= today);
    });
    if (!allPayableSales.length) throw new Error('There is no confirmed earned income available for this account yet. Store inputs cannot be paid out.');
  }
  var fees = Number(payout.fees || 0);
  var adjustments = Number(payout.adjustments || 0);
  if (!isFinite(gross) || gross <= 0) throw new Error('Gross payout must be positive.');
  if (!isFinite(fees) || fees < 0 || !isFinite(adjustments)) throw new Error('Invalid payout fees or adjustments.');

  if (sourceMode === 'amount' && linkedAccount) {
    var directUsdRate = Number(payout.sourceUsdRateToMad || 0);
    var available = allPayableSales.reduce(function(total, sale) {
      if (sale.currency === payout.currency) return total + Number(sale.sourceAmount || sale.amountUsd || 0);
      if (directUsdRate > 0 && rate.rateToMad > 0) return total + Number(sale.amountUsd || 0) * directUsdRate / rate.rateToMad;
      return total;
    }, 0);
    var priorDirectPayouts = getStorePilotPayouts().filter(function(item) {
      return item.storeId === payout.storeId && item.accountId === payout.accountId && item.sourceMode === 'amount';
    }).reduce(function(total, item) { return total + Number(item.grossAmount || item.netAmount || 0); }, 0);
    available = Math.max(0, available - priorDirectPayouts);
    if (available <= 0) throw new Error('The confirmed earned amount could not be calculated. Refresh the live exchange rate and try again.');
    if (gross > available + 0.01) throw new Error('Payout cannot exceed the remaining confirmed earned income (' + storePilotRoundMoney_(available) + ' ' + payout.currency + '). Store input is not included.');
  }

  var net = gross - fees + adjustments;
  if (net <= 0) throw new Error('Net payout must be positive.');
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
    rateSource: rate.source,
    accountId: linkedAccount ? linkedAccount.accountId : '',
    sourceMode: sourceMode,
    sourceUsdAmount: sourceUsdAmount || '',
    sourceUsdRateToMad: sourceUsdRateToMad,
    sourceScheduleIds: selectedSaleIds.join(','),
    sourceProducts: selectedSales.map(function(item) { return item.productName; }).join(', ')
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
  selectedSaleIds.forEach(function(id) {
    storePilotUpdateById_('15_payout_schedule', 'scheduleId', id, { status: 'received' });
  });
  storePilotInvalidateDashboardCache_();
  return normalized;
}

function saveStorePilotInput(input) {
  if (!input || !getStorePilotStores().some(function(store) { return store.storeId === input.storeId; })) throw new Error('Choose a store.');
  var amount = Number(input.amountUsd);
  if (!isFinite(amount) || amount <= 0) throw new Error('Enter a positive USD amount.');
  var row = {capitalId:'input-' + Utilities.getUuid(), storeId:input.storeId, date:Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'), amount:amount, currency:'USD', note:'Store input'};
  storePilotAppendObject_('2_capital', row);
  return row;
}
