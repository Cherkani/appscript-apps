var STOREPILOT_FX_API = 'https://api.frankfurter.dev/v2/rate/';

function storePilotLiveRateFor_(currency) {
  storePilotAssertCurrency_(currency);
  if (currency === 'MAD') {
    return { currency: 'MAD', quoteCurrency: 'MAD', rateToMad: 1, rateDate: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'), source: 'same currency' };
  }
  var retrievedAt = new Date();
  var response;
  try {
    response = UrlFetchApp.fetch(STOREPILOT_FX_API + currency.toLowerCase() + '/mad', { muteHttpExceptions: true });
  } catch (error) {
    response = null;
  }
  if (!response) throw new Error('Live exchange rate unavailable for ' + currency + '. Try again or enter a manual rate.');
  var code = response.getResponseCode();
  if (code < 200 || code >= 300) {
    throw new Error('Live exchange rate unavailable for ' + currency + '. Try again or enter a manual rate.');
  }
  var payload;
  try {
    payload = JSON.parse(response.getContentText());
  } catch (error) {
    throw new Error('Live exchange rate unavailable for ' + currency + '. Try again or enter a manual rate.');
  }
  var rateToMad = Number(payload.rate);
  if (!isFinite(rateToMad) || rateToMad <= 0) {
    throw new Error('Live exchange rate unavailable for ' + currency + '. Try again or enter a manual rate.');
  }
  return {
    currency: currency,
    quoteCurrency: 'MAD',
    rateToMad: rateToMad,
    rateDate: Utilities.formatDate(retrievedAt, Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    source: 'Frankfurter live at save',
    retrievedAt: retrievedAt
  };
}

function getStorePilotLiveExchangeRate(currency) {
  var code = arguments.length === 0 ? 'USD' : String(currency || '').trim().toUpperCase();
  var rate = storePilotLiveRateFor_(code);
  return { currency: rate.currency, rateToMad: rate.rateToMad, rateDate: rate.rateDate, source: rate.source };
}

function storePilotRateForSave_(currency, manualRate) {
  storePilotAssertCurrency_(currency);
  if (currency === 'MAD') {
    return { currency: 'MAD', rateToMad: 1, rateDate: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'), source: 'same currency' };
  }
  if (manualRate !== undefined && manualRate !== null && manualRate !== '') {
    storePilotAssertPositiveNumber_(manualRate, 'Exchange rate');
    return {
      currency: currency,
      rateToMad: Number(manualRate),
      rateDate: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
      source: 'manual'
    };
  }
  try {
    return storePilotLiveRateFor_(currency);
  } catch (error) {
    var cached = typeof storePilotLatestRateFor_ === 'function' ? storePilotLatestRateFor_(currency) : null;
    if (!cached || !cached.rateToMad) throw error;
    return {
      currency: currency,
      rateToMad: Number(cached.rateToMad),
      rateDate: cached.rateDate,
      source: 'cached after live failure'
    };
  }
}

function fetchStorePilotExchangeRates() {
  var ss = storePilotSpreadsheet_();
  var sheet = ss.getSheetByName('4_exchange_rates');
  if (!sheet) throw new Error('Run setupStorePilot() before fetching rates.');

  var retrievedAt = new Date();
  var rateDate = Utilities.formatDate(retrievedAt, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var rows = STOREPILOT_SUPPORTED_CURRENCIES.filter(function(currency) { return currency !== 'MAD'; }).map(function(currency) {
    var response = UrlFetchApp.fetch(STOREPILOT_FX_API + currency.toLowerCase() + '/mad', { muteHttpExceptions: true });
    var code = response.getResponseCode();
    if (code < 200 || code >= 300) throw new Error('FX request failed for ' + currency + ': HTTP ' + code);
    var payload = JSON.parse(response.getContentText());
    return [
      Utilities.getUuid(), rateDate, currency, 'MAD', Number(payload.rate),
      'Frankfurter', retrievedAt, 'automatic'
    ];
  });

  rows.forEach(function(row) {
    storePilotAppendObject_('4_exchange_rates', {rateId:row[0], rateDate:row[1], baseCurrency:row[2], quoteCurrency:row[3], rate:row[4], source:row[5], retrievedAt:row[6], status:row[7]});
  });
  storePilotInvalidateDashboardCache_();
  return rows.map(function(row) { return { currency: row[2], rateToMad: row[4], rateDate: row[1], source: row[5] }; });
}

function createStorePilotFxTrigger() {
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === 'fetchStorePilotExchangeRates') ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger('fetchStorePilotExchangeRates').timeBased().everyDays(1).atHour(6).create();
}

function getLatestStorePilotRates() {
  var sheet = storePilotSpreadsheet_().getSheetByName('4_exchange_rates');
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getDataRange().getValues().slice(1).filter(function(row) { return row[7] !== 'error'; });
  var latest = {};
  values.forEach(function(row) {
    var key = row[2] + ':' + row[3];
    if (!latest[key] || new Date(row[6]) > new Date(latest[key].retrievedAt)) {
      latest[key] = {
        rateId: row[0],
        currency: row[2],
        quoteCurrency: row[3],
        rateToMad: Number(row[4]),
        rateDate: row[1] instanceof Date && !isNaN(row[1].getTime())
          ? Utilities.formatDate(row[1], Session.getScriptTimeZone(), 'yyyy-MM-dd')
          : String(row[1] || '').slice(0, 10),
        source: row[5],
        retrievedAt: row[6] instanceof Date && !isNaN(row[6].getTime())
          ? Utilities.formatDate(row[6], Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss")
          : String(row[6] || '')
      };
    }
  });
  return Object.keys(latest).map(function(key) { return latest[key]; });
}

function getStorePilotSettingsRates() {
  return {rates:['USD','GBP','CAD','AUD'].map(function(currency) {
    return getStorePilotLiveExchangeRate(currency);
  }), retrievedAt:new Date().toISOString()};
}
