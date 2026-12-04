function seedStorePilotSmokeData() {
  return seedStorePilotRichDemoData();
}

/**
 * Public one-click entry point for loading the five-account demo dataset.
 *
 * Demo rows use reserved IDs and are appended without overwriting user rows.
 * Re-running after a completed seed returns the existing status instead of
 * inserting duplicates.
 */
function fillStorePilotDemoData() {
  return seedStorePilotRichDemoData();
}

function seedStorePilotRichDemoData() {
  setupStorePilot();
  var existingDemoData = getStorePilotDemoDataStatus();
  if (existingDemoData.hasDemoData) {
    return {
      ok: true,
      alreadySeeded: true,
      seededStores: 0,
      stores: getStorePilotStores(),
      demoData: existingDemoData,
      dashboard: getStorePilotDashboardData()
    };
  }

  [
    ['CAD', 6.80],
    ['AUD', 6.20],
    ['GBP', 12.70]
  ].forEach(function(rate, index) {
    storePilotAppendObject_('4_exchange_rates', {
      rateId: 'demo-rate-' + index,
      rateDate: '2026-11-26',
      baseCurrency: rate[0],
      quoteCurrency: 'MAD',
      rate: rate[1],
      source: 'demo-manual-rate',
      retrievedAt: new Date('2026-11-26T08:00:00Z'),
      status: 'manual-demo'
    });
  });

  var accounts = [
    {
      name: 'Demo North Star', domain: 'demo-north-star.myshopify.com', currency: 'CAD', rate: 6.80, capital: 3200,
      products: [['demo-ns-hoodie', 'North Star Hoodie', 12, 48], ['demo-ns-mug', 'North Star Mug', 30, 12]],
      payouts: [['2026-10-04', 780, 'demo-ns-payout-1'], ['2026-11-05', 1240, 'demo-ns-payout-2']],
      ads: [['2026-10-08', 'Winter launch', 180], ['2026-11-08', 'Retargeting', 240]],
      bill: ['Shopify Basic', 'Shopify', '2026-12-05', 39], debt: ['shopify', 'North Star supplier', 'i_owe', 420]
    },
    {
      name: 'Demo Maple Market', domain: 'demo-maple-market.myshopify.com', currency: 'CAD', rate: 6.80, capital: 4800,
      products: [['demo-mm-candle', 'Maple Candle', 40, 18], ['demo-mm-box', 'Gift Box', 20, 32]],
      payouts: [['2026-10-12', 1120, 'demo-mm-payout-1'], ['2026-11-12', 1860, 'demo-mm-payout-2']],
      ads: [['2026-10-14', 'Holiday prospecting', 310], ['2026-11-14', 'Gift retargeting', 390]],
      bill: ['Email platform', 'Mailer Demo', '2026-12-12', 29], debt: ['global', 'Marketing partner', 'owed_to_me', 250]
    },
    {
      name: 'Demo Southern Tide', domain: 'demo-southern-tide.myshopify.com', currency: 'AUD', rate: 6.20, capital: 5400,
      products: [['demo-st-cap', 'Southern Tide Cap', 35, 22], ['demo-st-tote', 'Southern Tide Tote', 18, 45]],
      payouts: [['2026-10-18', 980, 'demo-st-payout-1'], ['2026-11-18', 1530, 'demo-st-payout-2']],
      ads: [['2026-10-20', 'Coastal collection', 260], ['2026-11-20', 'Lookalike audience', 330]],
      bill: ['Shopify theme tools', 'Theme Demo', '2026-12-18', 24], debt: ['shopify', 'Southern Tide supplier', 'i_owe', 680]
    },
    {
      name: 'Demo London Loom', domain: 'demo-london-loom.myshopify.com', currency: 'GBP', rate: 12.70, capital: 6200,
      products: [['demo-ll-scarf', 'London Loom Scarf', 24, 35], ['demo-ll-bag', 'London Loom Bag', 16, 62]],
      payouts: [['2026-10-22', 860, 'demo-ll-payout-1'], ['2026-11-22', 1320, 'demo-ll-payout-2']],
      ads: [['2026-10-23', 'Autumn editorial', 170], ['2026-11-23', 'Creator campaign', 280]],
      bill: ['Analytics app', 'Analytics Demo', '2026-12-22', 19], debt: ['global', 'London freelance designer', 'i_owe', 350]
    },
    {
      name: 'Demo Atlas Home', domain: 'demo-atlas-home.myshopify.com', currency: 'AUD', rate: 6.20, capital: 7100,
      products: [['demo-ah-lamp', 'Atlas Table Lamp', 14, 95], ['demo-ah-print', 'Atlas Art Print', 50, 16]],
      payouts: [['2026-10-26', 1410, 'demo-ah-payout-1'], ['2026-11-26', 2140, 'demo-ah-payout-2']],
      ads: [['2026-10-27', 'Home refresh', 420], ['2026-11-27', 'Holiday interiors', 510]],
      bill: ['Domain renewal', 'Domain Demo', '2026-11-30', 18], debt: ['shopify', 'Atlas Home supplier', 'i_owe', 890]
    }
  ];

  accounts.forEach(function(account, accountIndex) {
    var store = saveStorePilotStore({
      storeName: account.name,
      shopifyDomain: account.domain,
      defaultCurrency: account.currency,
      lowBalanceThreshold: 500
    });

    saveStorePilotTransaction({
      transactionId: 'demo-capital-' + accountIndex,
      storeId: store.storeId,
      date: '2026-01-0' + (accountIndex + 1),
      type: 'capital', category: 'capital', amount: account.capital,
      currency: account.currency, rateToMad: account.rate, rateSource: 'demo'
    });

    account.products.forEach(function(product) {
      saveStorePilotProductPurchase({
        itemId: product[0], storeId: store.storeId, purchaseDate: '2026-0' + (accountIndex + 2) + '-10',
        sku: product[0], productName: product[1], quantity: product[2], unitPrice: product[3],
        currency: account.currency, rateToMad: account.rate, supplier: account.name + ' supplier'
      });
    });

    account.payouts.forEach(function(payout) {
      saveStorePilotPayout({
        payoutId: payout[2], storeId: store.storeId, payoutDate: payout[0], grossAmount: payout[1],
        fees: Math.round(payout[1] * 0.025), adjustments: 0, currency: account.currency,
        rateToMad: account.rate, reference: payout[2], status: 'reconciled'
      });
    });

    account.ads.forEach(function(ad, adIndex) {
      saveStorePilotAdSpend({
        adSpendId: 'demo-ad-' + accountIndex + '-' + adIndex, storeId: store.storeId,
        date: ad[0], campaignName: ad[1], adAccount: account.name + ' Ads', amount: ad[2],
        currency: account.currency, rateToMad: account.rate, objective: 'Conversions'
      });
    });

    saveStorePilotSubscription({
      subscriptionId: 'demo-sub-' + accountIndex, storeId: store.storeId, name: account.bill[0], provider: account.bill[1],
      scope: 'store', amount: account.bill[3], currency: account.currency, rateToMad: account.rate,
      frequency: 'monthly', nextBillingDate: account.bill[2], reminderLeadDays: 5
    });

    var debt = saveStorePilotDebt({
      debtId: 'demo-debt-' + accountIndex, debtType: account.debt[0], storeId: account.debt[0] === 'global' ? '' : store.storeId,
      personEntity: account.debt[1], direction: account.debt[2], originalAmount: account.debt[3],
      currency: account.currency, rateToMad: account.rate, dueDate: '2026-12-28'
    });
    if (accountIndex % 2 === 0) {
      saveStorePilotDebtPayment({
        paymentId: 'demo-debt-payment-' + accountIndex, debtId: debt.debtId, paymentDate: '2026-11-15',
        amount: Math.round(account.debt[3] * 0.25), currency: account.currency, rateToMad: account.rate
      });
    }

    saveStorePilotTransaction({
      transactionId: 'demo-withdrawal-' + accountIndex, storeId: store.storeId, date: '2026-11-25',
      type: 'withdrawal', category: 'withdrawal', amount: 50 + accountIndex * 10, currency: account.currency,
      rateToMad: account.rate, actualMadAmount: (50 + accountIndex * 10) * account.rate - 3,
      rateSource: 'demo-bank-settlement', note: 'Demo withdrawal with bank adjustment'
    });
  });

  return {
    ok: true,
    alreadySeeded: false,
    seededStores: accounts.length,
    stores: getStorePilotStores(),
    dashboard: getStorePilotDashboardData()
  };
}

function getStorePilotDemoDataStatus(stores, transactions, relatedRows) {
  // The dashboard already loaded these two collections. Reuse them so checking
  // whether demo data exists does not trigger another scan of every data tab.
  if (!stores || !transactions) {
    var setup = getStorePilotSetupStatus();
    if (!setup.ready) return { hasDemoData: false, taggedRows: 0, hasDemoStores: false };
  }
  var storeRows = stores || getStorePilotStores();
  var transactionRows = transactions || getStorePilotTransactions();
  var demoRows = transactionRows.map(function(row) { return row.transactionId; });
  var referencedStoreIds = {};
  transactionRows.forEach(function(row) { if (row.storeId) referencedStoreIds[row.storeId] = true; });
  (relatedRows || []).forEach(function(rows) {
    (rows || []).forEach(function(row) {
      if (row.storeId) referencedStoreIds[row.storeId] = true;
      ['rateId', 'itemId', 'payoutId', 'adSpendId', 'subscriptionId', 'debtId'].forEach(function(key) {
        if (row[key]) demoRows.push(row[key]);
      });
    });
  });
  var taggedRows = demoRows.filter(function(id) { return String(id || '').indexOf('demo-') === 0; }).length;
  var hasDemoStores = storeRows.some(storePilotIsDemoStore_);
  var hasEmptyDemoStore = storeRows.some(function(store) {
    return storePilotIsDemoStore_(store) && !referencedStoreIds[store.storeId];
  });
  return {
    hasDemoData: taggedRows > 0 || hasEmptyDemoStore,
    taggedRows: taggedRows,
    hasDemoStores: hasDemoStores
  };
}

function eraseStorePilotDemoData() {
  var setup = getStorePilotSetupStatus();
  if (!setup.ready) throw new Error('Complete first-time setup before removing demo data.');

  var stores = getStorePilotStores();
  var demoStores = stores.filter(storePilotIsDemoStore_);
  var demoStoreIds = demoStores.map(function(store) { return store.storeId; });
  var demoSubscriptionIds = getStorePilotSubscriptions().filter(function(row) {
    return String(row.subscriptionId || '').indexOf('demo-') === 0;
  }).map(function(row) { return row.subscriptionId; });

  var definitions = [
    ['2_capital', 'capitalId'], ['3_transactions', 'transactionId'], ['4_exchange_rates', 'rateId'],
    ['5_products', 'itemId'], ['6_payouts', 'payoutId'], ['7_ad_spend', 'adSpendId'],
    ['8_subscriptions', 'subscriptionId'], ['9_debts', 'debtId'], ['10_debt_payments', 'paymentId']
  ];
  var removedBySheet = {};
  definitions.forEach(function(definition) {
    removedBySheet[definition[0]] = storePilotDeleteDemoRows_(definition[0], definition[1]);
  });
  if (demoSubscriptionIds.length) {
    removedBySheet['12_reminders'] = storePilotDeleteRowsWhere_('12_reminders', function(row) {
      return demoSubscriptionIds.indexOf(row.subscriptionId) !== -1;
    });
  }

  var referenceSheets = ['2_capital', '3_transactions', '5_products', '6_payouts', '7_ad_spend', '8_subscriptions', '9_debts'];
  var removableStoreIds = demoStoreIds.filter(function(storeId) {
    return !referenceSheets.some(function(sheetName) {
      return storePilotObjectsFromSheet_(storePilotSheet_(sheetName)).some(function(row) { return row.storeId === storeId; });
    });
  });
  removedBySheet['1_stores'] = storePilotDeleteRowsWhere_('1_stores', function(row) {
    return removableStoreIds.indexOf(row.storeId) !== -1;
  });

  var deletedRows = Object.keys(removedBySheet).reduce(function(total, name) { return total + removedBySheet[name]; }, 0);
  storePilotInvalidateDashboardCache_();
  return {
    deletedRows: deletedRows,
    removedBySheet: removedBySheet,
    retainedDemoStores: demoStoreIds.length - removableStoreIds.length,
    demoData: getStorePilotDemoDataStatus()
  };
}

function storePilotIsDemoStore_(store) {
  return /^Demo\s/i.test(String(store.storeName || '')) && /^demo-[a-z0-9-]+\.myshopify\.com$/i.test(String(store.shopifyDomain || ''));
}

function storePilotDeleteDemoRows_(sheetName, key) {
  return storePilotDeleteRowsWhere_(sheetName, function(row) {
    return String(row[key] || '').indexOf('demo-') === 0;
  });
}

function storePilotDeleteRowsWhere_(sheetName, predicate) {
  var sheet = storePilotSheet_(sheetName);
  var rows = storePilotObjectsFromSheet_(sheet);
  var deleteRowNumbers = [];
  rows.forEach(function(row, index) {
    if (predicate(row)) deleteRowNumbers.push(index + 2);
  });
  deleteRowNumbers.reverse().forEach(function(rowNumber) { sheet.deleteRow(rowNumber); });
  return deleteRowNumbers.length;
}
