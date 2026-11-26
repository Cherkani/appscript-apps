

function _ptGetRangeData(name) {
  const ss = SpreadsheetApp.getActive();
  const rg = ss.getRangeByName(name);
  if (!rg) throw new Error(`Named range "${name}" not found`);
  const vals = rg.getValues();
  if (vals.length < 2) return [];
  const hdr = vals[0];

  return vals.slice(1)
    .filter(r => r.some(c => c !== '' && c != null))
    .map(r => {
      const obj = {};
      hdr.forEach((h, i) => {
        let v = r[i];

        if (h.toLowerCase().includes('date') && v instanceof Date) {
          v = Utilities.formatDate(v, ss.getSpreadsheetTimeZone(), 'MM/dd/yyyy');
        }
        obj[h] = v;
      });
      return obj;
    });
}

function ptGetSuppliers()   { return _ptGetRangeData('RANGESUPPLIERS'); }
function ptGetPO() {
  const data = _ptGetRangeData('RANGEPO');

  data.forEach(r => Logger.log('PTPO row:', r['Supplier Name'], r['PO ID']));
  Logger.log('ptGetPO total rows:', data.length);
  return data;
}
function ptGetDimensions()  { return _ptGetRangeData('RANGEDIMENSIONS'); }
function ptGetAllPayments(){
  const payments = _ptGetRangeData('RANGEPAYMENTS');
  const suppliers = _ptGetRangeData('RANGESUPPLIERS');
  const supplierMap = suppliers.reduce((map, row) => {
    map[row['Supplier ID']] = row;
    return map;
  }, {});

  return payments.map(row => {
    const supplier = supplierMap[row['Supplier ID']] || {};
    return Object.assign({}, row, {
      'Supplier Name': supplier['Supplier Name'] || '',
      'State': supplier['State'] || '',
      'City': supplier['City'] || ''
    });
  });
}


function ptGenerateTrxID() {
  const existing = _ptGetRangeData('RANGEPAYMENTS').map(r => r['Trx ID']);
  let id;
  do {
    id = 'PT' + Math.floor(10000 + Math.random() * 90000);
  } while (existing.includes(id));
  return id;
}


function ptSaveNewPayment(rec) {
  const ss  = SpreadsheetApp.getActive();
  const rg  = ss.getRangeByName('RANGEPAYMENTS');
  const sh  = rg.getSheet();

  sh.appendRow([
    new Date(rec['Trx Date']),
    rec['Trx ID'],
    rec['Supplier ID'],
    rec['PO ID'],
    rec['Bill Num'],
    rec['PMT Mode'],
    rec['Amount Paid']
  ]);

  calcpopayments();
  calctotalpayments();
  poUpdatePOBalance();
  poUpdateBalancePayable();
  updatePaymentStatus();
}


function ptUpdatePayment(rec) {
  const ss  = SpreadsheetApp.getActive();
  const rg  = ss.getRangeByName('RANGEPAYMENTS');
  const sh  = rg.getSheet();
  const vs  = rg.getValues(), hdr = vs[0], dt = vs.slice(1);
  const col = hdr.indexOf('Trx ID');
  const idx = dt.findIndex(r => r[col] === rec['Trx ID']);
  if (idx < 0) throw new Error('Payment not found');
  const row = rg.getRow() + idx + 1;

  Object.keys(rec).forEach(h => {
    const ci = hdr.indexOf(h);
    if (ci >= 0) {
      let v = rec[h];
      if (h==='Trx Date')    v = new Date(v);
      if (h==='Amount Paid') v = parseFloat(v) || 0;
      sh.getRange(row, rg.getColumn()+ci).setValue(v);
    }
  });

  calcpopayments();
  calctotalpayments();
  poUpdatePOBalance();
  poUpdateBalancePayable();
  updatePaymentStatus();
}


function ptDeletePayment(trxID) {
  const ss  = SpreadsheetApp.getActive();
  const rg  = ss.getRangeByName('RANGEPAYMENTS');
  const sh  = rg.getSheet();
  const vs  = rg.getValues(), hdr = vs[0], dt = vs.slice(1);
  const idx = dt.findIndex(r => r[hdr.indexOf('Trx ID')] === trxID);
  if (idx < 0) return;
  sh.deleteRow(rg.getRow() + idx + 1);

  calcpopayments();
  calctotalpayments();
  poUpdatePOBalance();
  poUpdateBalancePayable();
  updatePaymentStatus();
}


function calcpopayments() {
  const ss   = SpreadsheetApp.getActive();
  const poR  = ss.getRangeByName('RANGEPO');
  const sh   = poR.getSheet();
  const vs   = poR.getValues(), hdr = vs[0], dt = vs.slice(1);
  const ciPO   = hdr.indexOf('PO ID');
  const ciPaid = hdr.indexOf('Total Paid');

  const pays = _ptGetRangeData('RANGEPAYMENTS');
  const map  = pays.reduce((m,r) => {
    const po = r['PO ID'], amt = parseFloat(r['Amount Paid'])||0;
    m[po] = (m[po]||0) + amt;
    return m;
  }, {});

  dt.forEach((row,i) => {
    sh.getRange(poR.getRow()+1+i, poR.getColumn()+ciPaid)
      .setValue(map[row[ciPO]]||0);
  });
}


function calctotalpayments() {
  const ss    = SpreadsheetApp.getActive();
  const supR  = ss.getRangeByName('RANGESUPPLIERS');
  const sh    = supR.getSheet();
  const vs    = supR.getValues(), hdr = vs[0], dt = vs.slice(1);
  const ciSup = hdr.indexOf('Supplier ID');
  const ciTot = hdr.indexOf('Total Payments');

  const poData = ss.getRangeByName('RANGEPO').getValues();
  const poHdr  = poData[0];
  const poDt   = poData.slice(1);
  const ciPoID   = poHdr.indexOf('Supplier ID');
  const ciPoPaid = poHdr.indexOf('Total Paid');

  const map = poDt.reduce((m,r) => {
    const s  = r[ciPoID], paid = parseFloat(r[ciPoPaid])||0;
    m[s] = (m[s]||0) + paid;
    return m;
  }, {});

  dt.forEach((row,i) => {
    sh.getRange(supR.getRow()+1+i, supR.getColumn()+ciTot)
      .setValue(map[row[ciSup]]||0);
  });
}


function updatePaymentStatus() {
  const ss    = SpreadsheetApp.getActive();
  const rng   = ss.getRangeByName('RANGEPO');
  if (!rng) throw new Error('Named range "RANGEPO" not found.');
  
  const sheet = rng.getSheet();
  const vals  = rng.getValues();
  if (vals.length < 2) return;  // no data rows
  
  const headers      = vals[0];
  const dataRows     = vals.slice(1);
  const colTotalAmt  = headers.indexOf('Total Amount');
  const colTotalPaid = headers.indexOf('Total Paid');
  const colStatus    = headers.indexOf('PMT Status');
  
  dataRows.forEach((row, i) => {

    const totalAmt = parseFloat(row[colTotalAmt]) || 0;
    let paid = row[colTotalPaid];
    paid = (paid === '' || paid == null || isNaN(paid)) 
             ? 0 
             : parseFloat(paid);

    let status;
    if (paid <= 0) {
      status = 'Pending';
    } else if (paid < totalAmt) {
      status = 'Partial Payment';
    } else {
      status = 'Paid';
    }

    sheet
      .getRange(rng.getRow() + 1 + i, rng.getColumn() + colStatus)
      .setValue(status);
  });
}
