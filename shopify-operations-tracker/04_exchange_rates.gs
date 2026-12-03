var STOREPILOT_FX_API = 'https://api.frankfurter.dev/v2/rate/';

function fetchStorePilotExchangeRates() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('4_exchange_rates');
  if (!sheet) throw new Error('Run setupStorePilot() before fetching rates.');

  var retrievedAt = new Date();
  var rateDate = Utilities.formatDate(retrievedAt, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var rows = STOREPILOT_SUPPORTED_CURRENCIES.map(function(currency) {
    var response = UrlFetchApp.fetch(STOREPILOT_FX_API + currency.toLowerCase() + '/mad', { muteHttpExceptions: true });
    var code = response.getResponseCode();
    if (code < 200 || code >= 300) throw new Error('FX request failed for ' + currency + ': HTTP ' + code);
    var payload = JSON.parse(response.getContentText());
    return [
      Utilities.getUuid(), rateDate, currency, 'MAD', Number(payload.rate),
      'Frankfurter', retrievedAt, 'automatic'
    ];
  });

  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  return rows.map(function(row) { return { currency: row[2], rateToMad: row[4], rateDate: row[1], source: row[5] }; });
}

function createStorePilotFxTrigger() {
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === 'fetchStorePilotExchangeRates') ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger('fetchStorePilotExchangeRates').timeBased().everyDays(1).atHour(6).create();
}

function getLatestStorePilotRates() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('4_exchange_rates');
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getDataRange().getValues().slice(1).filter(function(row) { return row[7] !== 'error'; });
  var latest = {};
  values.forEach(function(row) {
    var key = row[2] + ':' + row[3];
    if (!latest[key] || new Date(row[6]) > new Date(latest[key].retrievedAt)) {
      latest[key] = { rateId: row[0], currency: row[2], quoteCurrency: row[3], rateToMad: Number(row[4]), rateDate: row[1], source: row[5], retrievedAt: row[6] };
    }
  });
  return Object.keys(latest).map(function(key) { return latest[key]; });
}
