function getStorePilotSubscriptions() {
  return storePilotObjectsFromSheet_(storePilotSheet_('8_subscriptions'));
}

function getStorePilotUpcomingBills(subscriptions) {
  var today = new Date();
  var horizon = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
  var rows = subscriptions || getStorePilotSubscriptions();
  return rows.filter(function(item) {
    if (item.status !== 'active' || !item.nextBillingDate) return false;
    var due = new Date(item.nextBillingDate);
    return !isNaN(due.getTime()) && due <= horizon;
  }).sort(function(a, b) { return new Date(a.nextBillingDate) - new Date(b.nextBillingDate); });
}

function saveStorePilotSubscription(subscription) {
  if (!subscription || !subscription.name) throw new Error('Subscription name is required.');
  if (!subscription.storeId && subscription.scope !== 'global') throw new Error('Store is required for store subscriptions.');
  var amount = Number(subscription.amount);
  if (!isFinite(amount) || amount <= 0) throw new Error('Subscription amount must be positive.');
  var rate = storePilotRateForSave_(subscription.currency, subscription.rateToMad);
  var conversion = storePilotConvertToMad_(amount, subscription.currency, rate.rateToMad);
  var normalized = {
    subscriptionId: subscription.subscriptionId || 'sub-' + Utilities.getUuid().slice(0, 8),
    storeId: subscription.storeId || '',
    name: String(subscription.name).trim(),
    provider: subscription.provider || '',
    scope: subscription.scope || 'store',
    amount: amount,
    currency: conversion.currency,
    rateToMad: conversion.rateToMad,
    madAmount: conversion.madAmount,
    frequency: subscription.frequency || 'monthly',
    nextBillingDate: subscription.nextBillingDate,
    reminderLeadDays: Number(subscription.reminderLeadDays || 3),
    status: 'active',
    note: subscription.note || '',
    rateDate: rate.rateDate,
    rateSource: rate.source
  };
  storePilotAppendObject_('8_subscriptions', normalized);
  return normalized;
}

function createStorePilotReminderTrigger() {
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === 'processStorePilotReminders') ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger('processStorePilotReminders').timeBased().everyDays(1).atHour(7).create();
}

function processStorePilotReminders() {
  var reminders = getStorePilotUpcomingBills();
  var sheet = storePilotSheet_('12_reminders');
  var timezone = Session.getScriptTimeZone();
  var today = Utilities.formatDate(new Date(), timezone, 'yyyy-MM-dd');
  var existing = storePilotObjectsFromSheet_(sheet);
  reminders.forEach(function(item) {
    var alreadyCreated = existing.some(function(row) {
      var sentDate = row.sentAt instanceof Date ? Utilities.formatDate(row.sentAt, timezone, 'yyyy-MM-dd') : String(row.sentAt).slice(0, 10);
      var dueDate = row.dueDate instanceof Date ? Utilities.formatDate(row.dueDate, timezone, 'yyyy-MM-dd') : String(row.dueDate).slice(0, 10);
      return row.subscriptionId === item.subscriptionId && dueDate === String(item.nextBillingDate).slice(0, 10) && sentDate === today;
    });
    if (!alreadyCreated) storePilotAppendObject_('12_reminders', {reminderId:Utilities.getUuid(), subscriptionId:item.subscriptionId, dueDate:item.nextBillingDate, sentAt:new Date(), status:'upcoming'});
  });
  return reminders.length;
}
