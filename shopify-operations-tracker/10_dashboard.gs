function getStorePilotDashboardAggregates(transactions) {
  var byDate = {};
  var expenses = {};
  var currencies = {};
  var adsByDate = {};
  var payoutsByDate = {};

  (transactions || []).forEach(function(row) {
    var date = String(row.date || '').slice(0, 10) || 'Unknown';
    var mad = Number(row.madAmount || 0);
    var currency = row.currency || 'Unknown';
    byDate[date] = byDate[date] || { inflow: 0, outflow: 0 };
    currencies[currency] = (currencies[currency] || 0) + mad;
    if (row.direction === 'inflow') byDate[date].inflow += mad;
    if (row.direction === 'outflow') {
      byDate[date].outflow += mad;
      expenses[row.category || row.type || 'other'] = (expenses[row.category || row.type || 'other'] || 0) + mad;
    }
    if (row.type === 'facebook_ads') adsByDate[date] = (adsByDate[date] || 0) + mad;
    if (row.type === 'payout') payoutsByDate[date] = (payoutsByDate[date] || 0) + mad;
  });

  var dates = Object.keys(byDate).sort();
  var runningCash = 0;
  return {
    cashMovement: {
      labels: dates,
      inflows: dates.map(function(date) { return storePilotRoundMoney_(byDate[date].inflow); }),
      outflows: dates.map(function(date) { return storePilotRoundMoney_(byDate[date].outflow); }),
      cashBalance: dates.map(function(date) {
        runningCash += byDate[date].inflow - byDate[date].outflow;
        return storePilotRoundMoney_(runningCash);
      })
    },
    expenses: { labels: Object.keys(expenses), values: Object.keys(expenses).map(function(key) { return storePilotRoundMoney_(expenses[key]); }) },
    currencies: { labels: Object.keys(currencies), values: Object.keys(currencies).map(function(key) { return storePilotRoundMoney_(currencies[key]); }) },
    ads: { labels: Object.keys(adsByDate).sort(), values: Object.keys(adsByDate).sort().map(function(date) { return storePilotRoundMoney_(adsByDate[date]); }) },
    payouts: { labels: Object.keys(payoutsByDate).sort(), values: Object.keys(payoutsByDate).sort().map(function(date) { return storePilotRoundMoney_(payoutsByDate[date]); }) }
  };
}
