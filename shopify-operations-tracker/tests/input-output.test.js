const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
function context() {
  const c = { Utilities: {getUuid: () => 'id', formatDate: () => '2026-12-08'}, Session: {getScriptTimeZone: () => 'Africa/Casablanca'} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../06_payouts.gs'), 'utf8'), c);
  return c;
}
test('USD input only saves funding, without creating a sale or payout', () => {
  const c = context(), writes = [];
  c.getStorePilotStores = () => [{storeId:'s'}];
  c.storePilotAppendObject_ = (sheet, row) => writes.push({sheet, row});
  c.saveStorePilotInput({storeId:'s', amountUsd:100});
  assert.equal(writes.length, 1);
  assert.equal(writes[0].sheet, '2_capital');
  assert.equal(writes[0].row.amount, 100);
  assert.equal(writes[0].row.currency, 'USD');
  assert.throws(() => c.saveStorePilotInput({storeId:'s', amountUsd:-1}));
  assert.throws(() => c.saveStorePilotInput({storeId:'missing', amountUsd:100}));
});
test('closing from a due notification closes the event without recording a payout', () => {
  const c = context(), updates = [];
  c.getStorePilotPayoutSchedule = () => [{scheduleId:'sale', storeId:'s', expectedDate:'2026-12-07', status:'waiting'}];
  c.setStorePilotStoreStatus = (id, status) => updates.push(status);
  c.storePilotUpdateById_ = (sheet, key, id, patch) => updates.push(patch.status);
  c.storePilotInvalidateDashboardCache_ = () => {};
  c.confirmStorePilotPayoutStoreStatus('sale', 'closed');
  assert.deepEqual(updates, ['closed', 'closed']);
});

test('marking a due notification wasted cancels only the payout without closing the store', () => {
  const c = context(), updates = [];
  let storeStatusCalls = 0;
  c.getStorePilotPayoutSchedule = () => [{scheduleId:'sale', storeId:'s', expectedDate:'2026-12-07', status:'waiting'}];
  c.setStorePilotStoreStatus = () => { storeStatusCalls += 1; };
  c.storePilotUpdateById_ = (sheet, key, id, patch) => updates.push(patch);
  c.storePilotInvalidateDashboardCache_ = () => {};
  c.confirmStorePilotPayoutStoreStatus('sale', 'wasted');
  assert.equal(storeStatusCalls, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(updates)), [{ storeStatusConfirmed: true, status: 'wasted' }]);
});

test('new product inherits country currency and ignores client currency', () => {
  for (const [country, currency] of [['UK','GBP'], ['Canada','CAD'], ['Australia','AUD']]) {
    const c = context();
    c.getStorePilotPayoutAccounts = () => [{storeId:'s', country, active:true}];
    c.storePilotAppendObject_ = () => {};
    const product = c.saveStorePilotCatalogProduct({storeId:'s', productName:'Example', salePrice:25, currency:'USD'});
    assert.equal(product.currency, currency);
    assert.equal(product.salePrice, 25);
    assert.equal(product.salePriceUsd, undefined);
  }
});

test('new product resolves currency when store has zero or multiple payout account currencies', () => {
  const unlinked = context();
  unlinked.getStorePilotPayoutAccounts = () => [];
  unlinked.getStorePilotStores = () => [{storeId:'s', defaultCurrency:'CAD'}];
  unlinked.storePilotAppendObject_ = () => {};
  assert.equal(unlinked.saveStorePilotCatalogProduct({storeId:'s', productName:'Chosen', salePrice:15, currency:'GBP'}).currency, 'GBP');
  assert.equal(unlinked.saveStorePilotCatalogProduct({storeId:'s', productName:'Defaulted', salePrice:15}).currency, 'CAD');

  const multi = context();
  multi.getStorePilotPayoutAccounts = () => [
    {storeId:'s', country:'UK', active:'TRUE'},
    {storeId:'s', country:'Canada', active:true},
    {storeId:'s', country:'Australia', active:false}
  ];
  multi.storePilotAppendObject_ = () => {};
  assert.equal(multi.saveStorePilotCatalogProduct({storeId:'s', productName:'UK item', salePrice:10, currency:'GBP'}).currency, 'GBP');
  assert.throws(() => multi.saveStorePilotCatalogProduct({storeId:'s', productName:'Bad currency', salePrice:10, currency:'AUD'}));
});

test('native sale keeps its amount and stores a USD equivalent for reports', () => {
  const c = context();
  c.getStorePilotProductCatalog = () => [{productId:'p', storeId:'s', productName:'Product', currency:'GBP', salePrice:25}];
  c.getStorePilotPayoutAccounts = () => [{accountId:'a', storeId:'s', country:'UK', durationDays:3, active:true}];
  c.getStorePilotLiveExchangeRate = currency => ({rateToMad:currency === 'GBP' ? 12 : 10});
  c.storePilotRoundMoney_ = value => Math.round(value * 100) / 100;
  c.storePilotAppendObject_ = () => {};
  c.saveStorePilotTransaction = () => {};
  c.storePilotInvalidateDashboardCache_ = () => {};
  const sale = c.saveStorePilotSale({storeId:'s', accountId:'a', productId:'p', quantity:2, amount:50});
  assert.equal(sale.currency, 'GBP');
  assert.equal(sale.sourceAmount, 50);
  assert.equal(sale.amountUsd, 60);
});

test('product orders calculate totals server-side and reject other-store products', () => {
  const c = context();
  c.getStorePilotProductCatalog = () => [
    {productId:'p', storeId:'s', productName:'One', salePrice:10, currency:'GBP'},
    {productId:'q', storeId:'s', productName:'Two', salePrice:20, currency:'GBP'},
    {productId:'x', storeId:'other', productName:'Other', salePrice:1, currency:'GBP'}
  ];
  c.getStorePilotPayoutAccounts = () => [{accountId:'a', storeId:'s', country:'UK', active:true, durationDays:3}];
  c.getStorePilotLiveExchangeRate = () => ({rateToMad:1});
  c.storePilotRoundMoney_ = n => n;
  c.storePilotAppendObject_ = () => {};
  c.saveStorePilotTransaction = () => {};
  c.storePilotInvalidateDashboardCache_ = () => {};
  const order = {storeId:'s', accountId:'a', orderMode:'products', amount:1, items:[{productId:'p', quantity:2}, {productId:'q', quantity:3}]};
  const saved = c.saveStorePilotSale(order);
  assert.equal(saved.sourceAmount, 80);
  assert.equal(JSON.parse(saved.lineItems).length, 2);
  assert.throws(() => c.saveStorePilotSale({...order, items:[{productId:'x', quantity:1}]}));
  assert.throws(() => c.saveStorePilotSale({...order, items:[]}));
  assert.throws(() => c.saveStorePilotSale({...order, items:[{productId:'p', quantity:0.5}]}));
  const direct = c.saveStorePilotSale({storeId:'s', accountId:'a', orderMode:'amount', currency:'CAD', amount:70});
  assert.equal(direct.currency, 'CAD');
  assert.equal(direct.sourceAmount, 70);
  assert.equal(direct.productName, 'Amount order');
});
