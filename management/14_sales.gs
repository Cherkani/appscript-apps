

function soShowSalesUI() {
  const html = HtmlService.createTemplateFromFile('13_sales')
      .evaluate()
      .setTitle('Sales Orders')
      .setWidth(1200).setHeight(700);
  SpreadsheetApp.getUi().showSidebar(html);
}


function soGetRangeDataAsObjects(rangeName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const range = ss.getRangeByName(rangeName);
  if (!range) {
    throw new Error(`Named range "${rangeName}" not found. Please verify it exists in your sheet.`);
  }

  const values = range.getValues();
  if (values.length < 2) {

    return [];
  }
  
  const headers = values[0];
  const rows    = values.slice(1)
    .filter(r => r.some(cell => cell !== '' && cell !== null));  // drop blank rows

  return rows.map(r => {
    const obj = {};
    headers.forEach((h,i) => obj[h] = r[i]);
    return obj;
  });
}


function soGetAllSO() {
  const ss       = SpreadsheetApp.getActive();
  const tz       = ss.getSpreadsheetTimeZone();
  const raw      = soGetRangeDataAsObjects('RANGESO');
  const customerMap = soGetCustomerMap_();
  return raw.map(row => {
    if (row['SO Date'] instanceof Date) {
      row['SO Date'] = Utilities.formatDate(row['SO Date'], tz, 'MM/dd/yyyy');
    }
    const customer = customerMap[row['Customer ID']] || {};
    row['Customer Name'] = customer.name || '';
    row['State'] = customer.state || '';
    row['City'] = customer.city || '';
    return row;
  });
}


function soGetCustomers() {
  try {
    return soGetRangeDataAsObjects('RANGECUSTOMERS');
  } catch (err) {

    console.error(err);
    throw new Error('soGetCustomers failed: ' + err.message);
  }
}


function soGetInventoryItems() {
  try {
    return soGetRangeDataAsObjects('RANGEINVENTORYITEMS');
  } catch (err) {
    console.error(err);
    throw new Error('soGetInventoryItems failed: ' + err.message);
  }
}

function soGetSODetails(soID) {
  const ss       = SpreadsheetApp.getActive();
  const tz       = ss.getSpreadsheetTimeZone();
  const raw      = soGetRangeDataAsObjects('RANGESD')
                     .filter(r => r['SO ID'] === soID);
  const itemMap = soGetItemMap_();
  return raw.map(row => {
    if (row['SO Date'] instanceof Date) {
      row['SO Date'] = Utilities.formatDate(row['SO Date'], tz, 'MM/dd/yyyy');
    }
    const item = itemMap[row['Item ID']] || {};
    row['Item Name'] = item.name || '';
    row['Item Type'] = item.type || '';
    row['Item Category'] = item.category || '';
    row['Item Subcategory'] = item.subcategory || '';
    return row;
  });
}


function soGenerateSOID() {
  const data = soGetRangeDataAsObjects('RANGESD');
  const existing = data.map(r=>r['SO ID']);
  let id;
  do {
    id = 'SO' + String(Math.floor(10000 + Math.random()*90000));
  } while (existing.indexOf(id) !== -1);
  return id;
}


function soGenerateSalesDetailID() {
  const data = soGetRangeDataAsObjects('RANGESD');
  const existing = data.map(r=>r['Detail ID']);
  let id;
  do {
    id = 'D' + String(Math.floor(10000 + Math.random()*90000));
  } while (existing.indexOf(id) !== -1);
  return id;
}


function soSaveNewSO(payload) {
  const ss = SpreadsheetApp.getActive();
  const soRange = ss.getRangeByName('RANGESO');
  const sdRange = ss.getRangeByName('RANGESD');
  const soSheet = soRange.getSheet();
  const sdSheet = sdRange.getSheet();

  const master = payload.master;
  soSheet.appendRow([
    new Date(master.date),
    master.soID,
    master.custID,
    master.inv,
    0,
    0,
    0,
    '',
    ''
  ]);

  payload.details.forEach(d=>{
    sdSheet.appendRow([
      new Date(d['SO Date']),
      d['SO ID'],
      d['Detail ID'],
      d['Customer ID'],
      d['Invoice Num'],
      d['Item ID'],
      d['QTY Sold'],
      d['Unit Price'],
      d['Price Excl Tax'],
      d['Tax Rate'],
      d['Total Tax'],
      d['Price Incl Tax'],
      d['Shipping Fees'],
      d['Total Sales Price']
    ]);
  });

  _soRecalcAll();
}

function soGetCustomerMap_() {
  const ss = SpreadsheetApp.getActive();
  const range = ss.getRangeByName('RANGECUSTOMERS');
  if (!range) return {};
  const values = range.getValues();
  const headers = values[0] || [];
  const idIndex = headers.indexOf('Customer ID');
  const nameIndex = headers.indexOf('Customer Name');
  const stateIndex = headers.indexOf('State');
  const cityIndex = headers.indexOf('City');
  const map = {};
  values.slice(1).forEach(row => {
    const id = row[idIndex];
    if (id) {
      map[id] = {
        name: row[nameIndex] || '',
        state: row[stateIndex] || '',
        city: row[cityIndex] || ''
      };
    }
  });
  return map;
}

function soGetItemMap_() {
  const ss = SpreadsheetApp.getActive();
  const range = ss.getRangeByName('RANGEINVENTORYITEMS');
  if (!range) return {};
  const values = range.getValues();
  const headers = values[0] || [];
  const idIndex = headers.indexOf('Item ID');
  const nameIndex = headers.indexOf('Item Name');
  const typeIndex = headers.indexOf('Item Type');
  const catIndex = headers.indexOf('Item Category');
  const subIndex = headers.indexOf('Item Subcategory');
  const map = {};
  values.slice(1).forEach(row => {
    const id = row[idIndex];
    if (id) {
      map[id] = {
        name: row[nameIndex] || '',
        type: row[typeIndex] || '',
        category: row[catIndex] || '',
        subcategory: row[subIndex] || ''
      };
    }
  });
  return map;
}












  
 
function soUpdateSODetails(rows) {
  const ss      = SpreadsheetApp.getActiveSpreadsheet();
  const sdRange = ss.getRangeByName('RANGESD');
  if (!sdRange) throw new Error('Named range "RANGESD" not found.');

  const sheet     = sdRange.getSheet();
  const startRow  = sdRange.getRow();
  const startCol  = sdRange.getColumn();
  const allValues = sdRange.getValues();
  const headers   = allValues[0];
  const data      = allValues.slice(1);
  const detailCol = headers.indexOf('Detail ID');

  rows.forEach(upd => {
    const did = upd['Detail ID'];

    const i = data.findIndex(r => r[detailCol] === did);
    if (i < 0) return;  // not found

    const sheetRow = startRow + 1 + i;

    Object.keys(upd).forEach(colName => {
      const colIdx = headers.indexOf(colName);
      if (colIdx < 0) return;

      let value = upd[colName];

      if (colName === 'SO Date') {
        value = new Date(value);
      }

      else if ([
        'QTY Sold','Unit Price','Price Excl Tax','Tax Rate',
        'Total Tax','Price Incl Tax','Shipping Fees','Total Sales Price'
      ].includes(colName)) {
        value = parseFloat(value) || 0;
      }

      sheet.getRange(sheetRow, startCol + colIdx).setValue(value);
    });
  });

  _soRecalcAll();
}


  
  function soDeleteDetail(detailID) {
    const ss      = SpreadsheetApp.getActive();
    const sdRange = ss.getRangeByName('RANGESD');
    const sheet   = sdRange.getSheet();
    const startRow= sdRange.getRow();
    const vals    = sdRange.getValues();
    const headers = vals[0];
    const data    = vals.slice(1);
    const colIdx  = headers.indexOf('Detail ID');

    const rowIdx = data.findIndex(r => r[colIdx] === detailID);
    if (rowIdx > -1) {
      sheet.deleteRow(startRow + 1 + rowIdx);
    }

    _soRecalcAll();
  }

  
  function _soRecalcAll() {
    soCalcTotalSOAmount();
    soCalcSOBalance();
    soUpdateQtySold();
    soCalcRemainingQty();
    soCalcReorderRequired();
    soCalcTotalSales();
    soCalcBalanceReceivable();
  }

  
  function soCalcTotalSOAmount() {
    const ss      = SpreadsheetApp.getActive();
    const soRange = ss.getRangeByName('RANGESO');
    const sheet   = soRange.getSheet();
    const startRow= soRange.getRow();
    const vals    = soRange.getValues();
    const headers = vals[0];
    const data    = vals.slice(1);

    const soIDCol    = headers.indexOf('SO ID');
    const totalCol   = headers.indexOf('Total SO Amount');
    const sdData     = soGetRangeDataAsObjects('RANGESD');

    data.forEach((row, i) => {
      const soID = row[soIDCol];
      const sum  = sdData
        .filter(d => d['SO ID'] === soID)
        .reduce((acc, cur) => acc + cur['Total Sales Price'], 0);
      sheet
        .getRange(startRow + 1 + i, soRange.getColumn() + totalCol)
        .setValue(sum);
    });
  }

  
  function soCalcSOBalance() {
    const ss      = SpreadsheetApp.getActive();
    const soRange = ss.getRangeByName('RANGESO');
    const sheet   = soRange.getSheet();
    const startRow= soRange.getRow();
    const vals    = soRange.getValues();
    const headers = vals[0];
    const data    = vals.slice(1);

    const totalCol    = headers.indexOf('Total SO Amount');
    const receivedCol = headers.indexOf('Total Received');
    const balCol      = headers.indexOf('SO Balance');

    data.forEach((row, i) => {
      const bal = (row[totalCol] || 0) - (row[receivedCol] || 0);
      sheet
        .getRange(startRow + 1 + i, soRange.getColumn() + balCol)
        .setValue(bal);
    });
  }

  
  function soUpdateQtySold() {
    const ss      = SpreadsheetApp.getActive();
    const invRange= ss.getRangeByName('RANGEINVENTORYITEMS');
    const sheet   = invRange.getSheet();
    const startRow= invRange.getRow();
    const vals    = invRange.getValues();
    const headers = vals[0];
    const data    = vals.slice(1);

    const itemIDCol = headers.indexOf('Item ID');
    const soldCol   = headers.indexOf('QTY Sold');
    const sdData    = soGetRangeDataAsObjects('RANGESD');

    data.forEach((row, i) => {
      const id  = row[itemIDCol];
      const sum = sdData
        .filter(d => d['Item ID'] === id)
        .reduce((acc, cur) => acc + cur['QTY Sold'], 0);
      sheet
        .getRange(startRow + 1 + i, invRange.getColumn() + soldCol)
        .setValue(sum);
    });
  }

  
  function soCalcRemainingQty() {
    const ss        = SpreadsheetApp.getActive();
    const invRange  = ss.getRangeByName('RANGEINVENTORYITEMS');
    const sheet     = invRange.getSheet();
    const startRow  = invRange.getRow();
    const vals      = invRange.getValues();
    const headers   = vals[0];
    const data      = vals.slice(1);

    const purchasedCol = headers.indexOf('QTY Purchased');
    const soldCol      = headers.indexOf('QTY Sold');
    const remainCol    = headers.indexOf('Remaining QTY');

    data.forEach((row, i) => {
      const rem = (row[purchasedCol] || 0) - (row[soldCol] || 0);
      sheet
        .getRange(startRow + 1 + i, invRange.getColumn() + remainCol)
        .setValue(rem);
    });
  }

  
  function soCalcReorderRequired() {
    const ss         = SpreadsheetApp.getActive();
    const invRange   = ss.getRangeByName('RANGEINVENTORYITEMS');
    const sheet      = invRange.getSheet();
    const startRow   = invRange.getRow();
    const vals       = invRange.getValues();
    const headers    = vals[0];
    const data       = vals.slice(1);

    const remainCol  = headers.indexOf('Remaining QTY');
    const levelCol   = headers.indexOf('Reorder Level');
    const reqCol     = headers.indexOf('Reorder Required');

    data.forEach((row, i) => {
      const flag = (row[remainCol] < row[levelCol]) ? 'Yes' : 'No';
      sheet
        .getRange(startRow + 1 + i, invRange.getColumn() + reqCol)
        .setValue(flag);
    });
  }

  
  function soCalcTotalSales() {
    const ss         = SpreadsheetApp.getActive();
    const custRange  = ss.getRangeByName('RANGECUSTOMERS');
    const sheet      = custRange.getSheet();
    const startRow   = custRange.getRow();
    const vals       = custRange.getValues();
    const headers    = vals[0];
    const data       = vals.slice(1);

    const custIDCol      = headers.indexOf('Customer ID');
    const totalSalesCol  = headers.indexOf('Total Sales');
    const sdData         = soGetRangeDataAsObjects('RANGESD');

    data.forEach((row, i) => {
      const cid = row[custIDCol];
      const sum = sdData
        .filter(d => d['Customer ID'] === cid)
        .reduce((acc, cur) => acc + cur['Total Sales Price'], 0);
      sheet
        .getRange(startRow + 1 + i, custRange.getColumn() + totalSalesCol)
        .setValue(sum);
    });
  }

  
  function soCalcBalanceReceivable() {
    const ss         = SpreadsheetApp.getActive();
    const custRange  = ss.getRangeByName('RANGECUSTOMERS');
    const sheet      = custRange.getSheet();
    const startRow   = custRange.getRow();
    const vals       = custRange.getValues();
    const headers    = vals[0];
    const data       = vals.slice(1);

    const totalSalesCol   = headers.indexOf('Total Sales');
    const receiptsCol     = headers.indexOf('Total Receipts');
    const balanceRecCol   = headers.indexOf('Balance Receivable');

    data.forEach((row, i) => {
      const bal = (row[totalSalesCol] || 0) - (row[receiptsCol] || 0);
      sheet
        .getRange(startRow + 1 + i, custRange.getColumn() + balanceRecCol)
        .setValue(bal);
    });
  }



