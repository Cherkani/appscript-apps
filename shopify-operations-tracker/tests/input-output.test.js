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
