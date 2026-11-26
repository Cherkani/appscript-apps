
function dashGetRows(rangeName) {
  const ss = SpreadsheetApp.getActive();
  const range = ss.getRangeByName(rangeName);
  if (!range) throw new Error('Named range ' + rangeName + ' not found');
  const [headers, ...values] = range.getValues();
  return values.map(row => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = row[i]);
    return obj;
  });
}


function dashGetDashboardData(month) {

  const sales = dashGetRows('RANGESD');
  const purchases = dashGetRows('RANGEPD');
  const receipts = dashGetRows('RANGERECEIPTS');
  const payments = dashGetRows('RANGEPAYMENTS');

  const salesFiltered = dashFilterByMonth_(sales, 'SO Date', month);
  const purchasesFiltered = dashFilterByMonth_(purchases, 'Date', month);
  const receiptsFiltered = dashFilterByMonth_(receipts, 'Trx Date', month);
  const paymentsFiltered = dashFilterByMonth_(payments, 'Trx Date', month);

  const customerMap = dashGetCustomerMap_();
  const supplierMap = dashGetSupplierMap_();
  const itemMap = dashGetItemMap_();

  const salesEnriched = salesFiltered.map(row => {
    const customer = customerMap[row['Customer ID']] || {};
    const item = itemMap[row['Item ID']] || {};
    return Object.assign({}, row, {
      'Customer Name': customer.name || '',
      'State': customer.state || '',
      'City': customer.city || '',
      'Item Type': item.type || ''
    });
  });

  const purchasesEnriched = purchasesFiltered.map(row => {
    const supplier = supplierMap[row['Supplier ID']] || {};
    const item = itemMap[row['Item ID']] || {};
    return Object.assign({}, row, {
      'State': supplier.state || '',
      'City': supplier.city || '',
      'Item Type': item.type || ''
    });
  });

  const totalSales = salesEnriched.reduce((sum, r) => sum + Number(r['Total Sales Price']||0), 0);
  const totalPurchases = purchasesEnriched.reduce((sum, r) => sum + Number(r['Total Purchase Price']||0), 0);
  const netProfit = totalSales - totalPurchases;

  const totalReceivable = totalSales - receiptsFiltered.reduce((sum, r) => sum + Number(r['Amount Received']||0), 0);
  const totalPayable = totalPurchases - paymentsFiltered.reduce((sum, r) => sum + Number(r['Amount Paid']||0), 0);

  const salesByCity = {};
  salesEnriched.forEach(r => {
    const city = r['City']||'Unknown';
    salesByCity[city] = (salesByCity[city]||0) + Number(r['Total Sales Price']||0);
  });
  const topLocation = Object.entries(salesByCity).sort((a,b)=>b[1]-a[1])[0]?.[0] || '';

  const salesByItem = {};
  salesEnriched.forEach(r => {
    const item = r['Item Type']||'Unknown';
    salesByItem[item] = (salesByItem[item]||0) + Number(r['Total Sales Price']||0);
  });
  const topItem = Object.entries(salesByItem).sort((a,b)=>b[1]-a[1])[0]?.[0] || '';

  const trendMap = {};
  salesEnriched.forEach(r => {
    const d = new Date(r['SO Date']);
    const key = Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-01');
    trendMap[key] = (trendMap[key]||0) + Number(r['Total Sales Price']||0);
  });
  const salesTrendDates = Object.keys(trendMap).sort();
  const salesTrendValues = salesTrendDates.map(d => trendMap[d]);

  const stateMap = {};
  salesEnriched.forEach(r => {
    const st = r['State']||'Unknown';
    stateMap[st] = (stateMap[st]||0) + Number(r['Total Sales Price']||0);
  });
  const salesByLocation = { labels: Object.keys(stateMap), values: Object.values(stateMap) };

  const catMap = {};
  salesEnriched.forEach(r => {
    const c = r['Item Type']||'Unknown';
    catMap[c] = (catMap[c]||0) + Number(r['Total Sales Price']||0);
  });
  const totalCat = Object.values(catMap).reduce((a,b)=>a+b,0);
  const salesByCategory = {
    labels: Object.keys(catMap),
    values: Object.values(catMap).map(v => (v/totalCat)*100)
  };

  const custMap = {};
  salesEnriched.forEach(r => {
    const c = r['Customer Name']||'Unknown';
    custMap[c] = (custMap[c]||0) + Number(r['Total Sales Price']||0);
  });
  const topCustArr = Object.entries(custMap).sort((a,b)=>b[1]-a[1]).slice(0,10);
  const topCustomers = { labels: topCustArr.map(a=>a[0]), values: topCustArr.map(a=>a[1]) };

  const purStateMap = {};
  purchasesEnriched.forEach(r => {
    const st = r['State']||'Unknown';
    purStateMap[st] = (purStateMap[st]||0) + Number(r['Total Purchase Price']||0);
  });
  const totalPurState = Object.values(purStateMap).reduce((a,b)=>a+b,0);
  const purchaseByLocation = {
    labels: Object.keys(purStateMap),
    values: Object.values(purStateMap).map(v=> (v/totalPurState)*100)
  };

  const purCatYear = {};
  purchasesEnriched.forEach(r => {
    const d = new Date(r['Date']);
    const y = d.getFullYear();
    const c = r['Item Type']||'Unknown';
    purCatYear[y] = purCatYear[y]||{};
    purCatYear[y][c] = (purCatYear[y][c]||0) + Number(r['Total Purchase Price']||0);
  });
  const years = Object.keys(purCatYear).sort();
  const items = Array.from(new Set(purchasesEnriched.map(r=>r['Item Type'])));
  const series = items.map(item => ({
    name: item,
    data: years.map(y => purCatYear[y][item]||0)
  }));
  const purchaseByCategory = { years, series };

  const treemapData = Object.entries(salesByCity)
    .sort((a,b)=>b[1]-a[1])
    .map(([city, val])=>({ x: city, y: val }));

  return {
    totalSales,
    totalPurchases,
    netProfit,
    totalReceivable,
    totalPayable,
    topLocation,
    topItem,
    salesTrend: { dates: salesTrendDates, values: salesTrendValues },
    salesByLocation,
    salesByCategory,
    topCustomers,
    purchaseByLocation,
    purchaseByCategory,
    salesByCity: treemapData
  };
}

function dashFilterByMonth_(rows, field, month) {
  if (!month) return rows;
  const filtered = rows.filter(row => {
    const value = row[field];
    const extracted = dashExtractMonth_(value);
    return extracted ? extracted === month : true;
  });
  return filtered.length ? filtered : rows;
}

function dashExtractMonth_(value) {
  if (!value) return '';
  if (value instanceof Date && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM');
  }
  const text = String(value).trim();
  const isoMatch = text.match(/^(\d{4})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}`;
  const slashMatch = text.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (slashMatch) return `${slashMatch[3]}-${slashMatch[1]}`;
  const monthMap = { Jan:'01', Feb:'02', Mar:'03', Apr:'04', May:'05', Jun:'06', Jul:'07', Aug:'08', Sep:'09', Oct:'10', Nov:'11', Dec:'12' };
  const wordMatch = text.match(/^([A-Za-z]{3})\/(\d{2})\/(\d{4})/);
  if (wordMatch && monthMap[wordMatch[1]]) {
    return `${wordMatch[3]}-${monthMap[wordMatch[1]]}`;
  }
  const date = new Date(text);
  if (!isNaN(date.getTime())) {
    return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM');
  }
  return '';
}

function dashGetCustomerMap_() {
  const customers = dashGetRows('RANGECUSTOMERS');
  return customers.reduce((map, row) => {
    map[row['Customer ID']] = {
      name: row['Customer Name'] || '',
      state: row['State'] || '',
      city: row['City'] || ''
    };
    return map;
  }, {});
}

function dashGetSupplierMap_() {
  const suppliers = dashGetRows('RANGESUPPLIERS');
  return suppliers.reduce((map, row) => {
    map[row['Supplier ID']] = {
      state: row['State'] || '',
      city: row['City'] || ''
    };
    return map;
  }, {});
}

function dashGetItemMap_() {
  const items = dashGetRows('RANGEINVENTORYITEMS');
  return items.reduce((map, row) => {
    map[row['Item ID']] = {
      type: row['Item Type'] || ''
    };
    return map;
  }, {});
}
